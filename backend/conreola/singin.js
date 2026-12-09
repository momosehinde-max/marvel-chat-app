const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { pool } = require('../db/pool');
const { getJwtSecret } = require('../config');

async function register(req, res) {
  const { name, number, pine } = req.body;
  if (typeof name !== 'string' || typeof number !== 'string'
    || typeof pine !== 'string' || !name.trim() || !number.trim() || !pine) {
    return res.status(400).json({
      messages: 'Name, phone number, and password are required.'
    });
  }

  const passwordHash = await bcrypt.hash(pine, 10);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query(
      'SELECT pg_advisory_xact_lock(hashtext($1))',
      [number]
    );
    const existingUser = await client.query(
      'SELECT id FROM users WHERE number = $1 LIMIT 1',
      [number]
    );

    if (existingUser.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        messages: 'This phone number already has an account.'
      });
    }

    const userResult = await client.query(
      `INSERT INTO users (id, name, number, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [crypto.randomBytes(12).toString('hex'), name, number, passwordHash]
    );
    const userId = userResult.rows[0].id;
    await client.query('COMMIT');

    const token = jwt.sign(
      { id: userId },
      getJwtSecret(),
      { expiresIn: '1h' }
    );
    return res.json({
      messages: 'Account created successfully.',
      token,
      id: userId
    });
  } catch (error) {
    await client.query('ROLLBACK').catch((rollbackError) => {
      console.error('Unable to roll back account registration:', rollbackError);
    });
    throw error;
  } finally {
    client.release();
  }
}

async function login(req, res) {
  const { number, pine } = req.body;
  if (typeof number !== 'string' || typeof pine !== 'string') {
    return res.status(400).json({
      messages: 'Phone number and password are required.'
    });
  }

  const result = await pool.query(
    `SELECT id, password_hash
     FROM users
     WHERE number = $1
     LIMIT 1`,
    [number]
  );
  const user = result.rows[0];
  if (!user) {
    return res.json({
      messages: 'Account not found.'
    });
  }

  const passwordMatches = await bcrypt.compare(pine, user.password_hash);
  if (!passwordMatches) {
    return res.json({
      messages: 'The password is incorrect.'
    });
  }

  const token = jwt.sign(
    { id: user.id },
    getJwtSecret(),
    { expiresIn: '1h' }
  );
  return res.json({
    messages: 'Logged in successfully.',
    token,
    id: user.id
  });
}

module.exports = {
  register,
  login
};
