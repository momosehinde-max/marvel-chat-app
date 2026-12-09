const test = require('node:test');
const assert = require('node:assert/strict');

process.env.DATABASE_URL = 'postgres://test:test@localhost:5432/test';

const { pool } = require('../db/pool');
const friends = require('../conreola/frend');
const messages = require('../conreola/message');
const accounts = require('../conreola/singin');

function responseRecorder() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

test('registration rejects a phone number that already has an account', async (t) => {
  const statements = [];
  let released = false;
  const client = {
    async query(sql, values) {
      statements.push({ sql, values });
      if (sql.includes('SELECT id FROM users')) {
        return { rows: [{ id: 'existing-id' }] };
      }
      return { rows: [] };
    },
    release() {
      released = true;
    }
  };
  const originalConnect = pool.connect;
  pool.connect = async () => client;
  t.after(() => {
    pool.connect = originalConnect;
  });

  const response = responseRecorder();
  await accounts.register({
    body: {
      name: 'New User',
      number: '5550100',
      pine: 'password'
    }
  }, response);

  assert.equal(response.statusCode, 409);
  assert.equal(response.body.messages, 'This phone number already has an account.');
  assert.deepEqual(statements.map(({ sql }) => sql), [
    'BEGIN',
    'SELECT pg_advisory_xact_lock(hashtext($1))',
    'SELECT id FROM users WHERE number = $1 LIMIT 1',
    'ROLLBACK'
  ]);
  assert.deepEqual(statements[1].values, ['5550100']);
  assert.equal(released, true);
});

test('accepting a friend request uses one transaction and creates both friendship edges', async (t) => {
  const statements = [];
  const client = {
    async query(sql, values) {
      statements.push({ sql, values });
      if (sql.includes('DELETE FROM friend_requests')) {
        return { rowCount: 1, rows: [] };
      }
      if (sql.includes('WHERE id = ANY')) {
        return { rowCount: 2, rows: [{ id: 'receiver-id' }, { id: 'sender-id' }] };
      }
      return { rowCount: 1, rows: [] };
    },
    release() {}
  };
  const originalConnect = pool.connect;
  pool.connect = async () => client;
  t.after(() => {
    pool.connect = originalConnect;
  });

  const response = responseRecorder();
  await friends.asept({
    user: 'receiver-id',
    params: { id: 'sender-id' }
  }, response);

  assert.equal(response.body.messages, 'Friend request accepted.');
  assert.equal(statements[0].sql, 'BEGIN');
  assert.equal(statements.at(-1).sql, 'COMMIT');
  const deletion = statements.find(({ sql }) => sql.includes('DELETE FROM friend_requests'));
  assert.deepEqual(deletion.values, ['sender-id', 'receiver-id']);
  const insertion = statements.find(({ sql }) => sql.includes('INSERT INTO friendships'));
  assert.deepEqual(insertion.values, ['receiver-id', 'sender-id']);
  assert.match(insertion.sql, /VALUES \([\s\S]*\$1, \$2[\s\S]*\$2, \$1/);
});

test('does not create friendship edges when no pending request exists', async (t) => {
  const statements = [];
  const client = {
    async query(sql) {
      statements.push(sql);
      if (sql.includes('DELETE FROM friend_requests')) {
        return { rowCount: 0, rows: [] };
      }
      return { rowCount: 2, rows: [{ id: 'receiver-id' }, { id: 'sender-id' }] };
    },
    release() {}
  };
  const originalConnect = pool.connect;
  pool.connect = async () => client;
  t.after(() => {
    pool.connect = originalConnect;
  });

  const response = responseRecorder();
  await friends.asept({
    user: 'receiver-id',
    params: { id: 'sender-id' }
  }, response);

  assert.equal(response.body.messages, 'Friend request not found.');
  assert.equal(statements.at(-1), 'ROLLBACK');
  assert.equal(statements.some((sql) => sql.includes('INSERT INTO friendships')), false);
});

test('message history is parameterized and ordered oldest first', async (t) => {
  const originalQuery = pool.query;
  let captured;
  pool.query = async (sql, values) => {
    captured = { sql, values };
    return { rows: [] };
  };
  t.after(() => {
    pool.query = originalQuery;
  });

  const response = responseRecorder();
  await messages.getMessages({
    user: 'my-id',
    params: { id: 'friend-id' }
  }, response);

  assert.deepEqual(captured.values, ['my-id', 'friend-id']);
  assert.match(captured.sql, /ORDER BY created_at ASC/);
  assert.deepEqual(response.body, { messages: [] });
});

test('message deletion is restricted to the sending account', async (t) => {
  const originalQuery = pool.query;
  let captured;
  pool.query = async (sql, values) => {
    captured = { sql, values };
    return { rows: [{ _id: 'message-id', receiver: 'friend-id' }] };
  };
  t.after(() => {
    pool.query = originalQuery;
  });

  const deleted = await messages.deleteMessage('my-id', 'message-id');

  assert.deepEqual(captured.values, ['message-id', 'my-id']);
  assert.match(captured.sql, /WHERE id = \$1 AND sender_id = \$2/);
  assert.deepEqual(deleted, { _id: 'message-id', receiver: 'friend-id' });
});
