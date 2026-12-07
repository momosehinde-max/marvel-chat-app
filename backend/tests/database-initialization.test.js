const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

process.env.DATABASE_URL = 'postgres://test:test@localhost:5432/test';

const { initializeDatabase } = require('../db/pool');

const expectedTables = {
  users: 'users',
  friendships: 'friendships',
  friend_requests: 'friend_requests',
  messages: 'messages',
  statuses: 'statuses'
};

function fakePool(t, tables) {
  const statements = [];
  let released = false;
  const client = {
    async query(sql) {
      statements.push(sql);
      if (sql.includes("to_regclass('users')")) {
        return { rows: [tables] };
      }
      return { rows: [] };
    },
    release() {
      released = true;
    }
  };

  t.after(() => {
    assert.equal(released, true);
  });

  return {
    statements,
    pool: {
      async connect() {
        return client;
      }
    }
  };
}

test('initializes the existing schema before verifying all required tables', async (t) => {
  const fake = fakePool(t, expectedTables);
  const schemaPath = path.join(__dirname, '..', 'scripts', 'neon-schema.sql');

  await initializeDatabase(fake.pool);

  assert.equal(fake.statements[0], 'BEGIN');
  assert.equal(fake.statements[1], fs.readFileSync(schemaPath, 'utf8'));
  assert.match(fake.statements[1], /CREATE TABLE IF NOT EXISTS users/);
  assert.match(fake.statements[1], /CREATE TABLE IF NOT EXISTS statuses/);
  assert.match(fake.statements[2], /to_regclass\('friend_requests'\)/);
  assert.equal(fake.statements[3], 'COMMIT');
  assert.equal(fake.statements.some((sql) => /\b(DROP|TRUNCATE|DELETE)\b/i.test(sql)), false);
});

test('rolls back and reports a missing table after schema initialization', async (t) => {
  const fake = fakePool(t, {
    users: 'users',
    friendships: 'friendships',
    friend_requests: 'friend_requests',
    messages: 'messages',
    statuses: null
  });

  await assert.rejects(
    initializeDatabase(fake.pool),
    /missing tables: statuses/
  );
  assert.equal(fake.statements.at(-1), 'ROLLBACK');
});
