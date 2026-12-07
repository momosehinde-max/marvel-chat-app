const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL must be set to the Neon PostgreSQL connection string.');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: true }
});

const schemaPath = path.join(__dirname, '..', 'scripts', 'neon-schema.sql');
const verificationQuery = `
    SELECT
      to_regclass('users') AS users,
      to_regclass('friendships') AS friendships,
      to_regclass('friend_requests') AS friend_requests,
      to_regclass('messages') AS messages,
      to_regclass('statuses') AS statuses
  `;

async function initializeDatabase(databasePool = pool) {
  const schema = fs.readFileSync(schemaPath, 'utf8');
  const client = await databasePool.connect();

  try {
    await client.query('BEGIN');
    await client.query(schema);

    const result = await client.query(verificationQuery);
    const missingTables = Object.entries(result.rows[0])
      .filter(([, table]) => !table)
      .map(([name]) => name);

    if (missingTables.length > 0) {
      throw new Error(
        `Neon schema initialization failed; missing tables: ${missingTables.join(', ')}.`
      );
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch((rollbackError) => {
      console.error('Unable to roll back Neon schema initialization:', rollbackError);
    });
    throw error;
  } finally {
    client.release();
  }
}

async function connectDatabase() {
  await initializeDatabase();
}

module.exports = {
  pool,
  connectDatabase,
  initializeDatabase
};
