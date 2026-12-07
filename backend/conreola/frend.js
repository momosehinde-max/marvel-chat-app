const { pool } = require('../db/pool');

async function user(req, res) {
  const result = await pool.query(
    `SELECT u.id AS "_id", u.name, u.profile_image AS "profileImage"
     FROM users AS u
     WHERE u.id <> $1
       AND NOT EXISTS (
         SELECT 1 FROM friendships AS f
         WHERE f.user_id = $1 AND f.friend_id = u.id
       )
       AND NOT EXISTS (
         SELECT 1 FROM friend_requests AS r
         WHERE r.sender_id = u.id AND r.receiver_id = $1
       )
       AND NOT EXISTS (
         SELECT 1 FROM friend_requests AS r
         WHERE r.sender_id = $1 AND r.receiver_id = u.id
       )
     ORDER BY u.name, u.id`,
    [req.user]
  );

  return res.json({
    user: result.rows
  });
}

async function request(req, res) {
  const requesterId = req.user;
  const friendId = req.params.id;
  if (requesterId === friendId) {
    return res.status(400).json({
      message: 'You cannot send a friend request to yourself.'
    });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const participants = await client.query(
      `SELECT id FROM users
       WHERE id = ANY($1::text[])
       ORDER BY id
       FOR UPDATE`,
      [[requesterId, friendId]]
    );
    if (participants.rowCount !== 2) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        message: 'User not found.'
      });
    }

    const existingFriendship = await client.query(
      `SELECT 1 FROM friendships
       WHERE (user_id = $1 AND friend_id = $2)
          OR (user_id = $2 AND friend_id = $1)
       LIMIT 1`,
      [requesterId, friendId]
    );
    if (existingFriendship.rowCount > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        message: 'You are already friends.'
      });
    }

    const existingRequest = await client.query(
      `SELECT 1 FROM friend_requests
       WHERE sender_id = $1 AND receiver_id = $2`,
      [requesterId, friendId]
    );
    if (existingRequest.rowCount > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        message: 'Friend request already sent.'
      });
    }

    await client.query(
      `INSERT INTO friend_requests (sender_id, receiver_id, position)
       SELECT $1, $2, COALESCE(MAX(position), -1) + 1
       FROM friend_requests
       WHERE receiver_id = $2`,
      [requesterId, friendId]
    );
    await client.query('COMMIT');

    return res.status(201).json({
      message: 'Friend request sent.'
    });
  } catch (error) {
    await client.query('ROLLBACK').catch((rollbackError) => {
      console.error('Unable to roll back friend request:', rollbackError);
    });
    throw error;
  } finally {
    client.release();
  }
}

async function seerequest(req, res) {
  const userResult = await pool.query(
    'SELECT id FROM users WHERE id = $1',
    [req.user]
  );
  if (userResult.rowCount === 0) {
    return res.status(404).json({
      message: 'User not found'
    });
  }

  const result = await pool.query(
    `SELECT u.id AS "_id", u.name, u.number,
            u.profile_image AS "profileImage"
     FROM friend_requests AS r
     JOIN users AS u ON u.id = r.sender_id
     WHERE r.receiver_id = $1
     ORDER BY r.position ASC`,
    [req.user]
  );

  return res.json({
    request: result.rows
  });
}

async function asept(req, res) {
  const receiverId = req.user;
  const requesterId = req.params.id;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const participants = await client.query(
      `SELECT id FROM users
       WHERE id = ANY($1::text[])
       ORDER BY id
       FOR UPDATE`,
      [[receiverId, requesterId]]
    );
    if (participants.rowCount !== 2) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        messages: 'User not found.'
      });
    }

    const removed = await client.query(
      `DELETE FROM friend_requests
       WHERE sender_id = $1 AND receiver_id = $2`,
      [requesterId, receiverId]
    );
    if (removed.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.json({
        messages: 'Friend request not found.'
      });
    }

    await client.query(
      `INSERT INTO friendships (user_id, friend_id, position)
       VALUES (
         $1, $2,
         COALESCE((SELECT MAX(position) + 1 FROM friendships WHERE user_id = $1), 0)
       ), (
         $2, $1,
         COALESCE((SELECT MAX(position) + 1 FROM friendships WHERE user_id = $2), 0)
       )
       ON CONFLICT (user_id, friend_id) DO NOTHING`,
      [receiverId, requesterId]
    );
    await client.query('COMMIT');

    return res.json({
      messages: 'Friend request accepted.'
    });
  } catch (error) {
    await client.query('ROLLBACK').catch((rollbackError) => {
      console.error('Unable to roll back friend acceptance:', rollbackError);
    });
    throw error;
  } finally {
    client.release();
  }
}

async function seefrend(req, res) {
  const userResult = await pool.query(
    'SELECT id FROM users WHERE id = $1',
    [req.user]
  );
  if (userResult.rowCount === 0) {
    return res.status(404).json({
      messages: 'Please log in.'
    });
  }

  const result = await pool.query(
    `SELECT u.id AS "_id", u.name, u.profile_image AS "profileImage"
     FROM friendships AS f
     JOIN users AS u ON u.id = f.friend_id
     WHERE f.user_id = $1
     ORDER BY f.position ASC`,
    [req.user]
  );

  return res.json({
    friend: result.rows
  });
}

module.exports = {
  user,
  request,
  seerequest,
  asept,
  seefrend
};
