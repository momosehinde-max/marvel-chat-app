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
  const userResult = await pool.query(
    `INSERT INTO users (id, name, number, password_hash)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [crypto.randomBytes(12).toString('hex'), name, number, passwordHash]
  );
  const userId = userResult.rows[0].id;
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
