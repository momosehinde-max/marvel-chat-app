const { pool } = require('../db/pool');

async function getMessages(req, res) {
  const result = await pool.query(
    `SELECT id AS "_id", sender_id AS sender, receiver_id AS receiver,
            message, created_at AS "createdAt", version AS "__v"
     FROM messages
     WHERE (sender_id = $1 AND receiver_id = $2)
        OR (sender_id = $2 AND receiver_id = $1)
     ORDER BY created_at ASC, id ASC`,
    [req.user, req.params.id]
  );

  return res.json({
    messages: result.rows
  });
}

async function deleteMessage(senderId, messageId) {
  const result = await pool.query(
    `DELETE FROM messages
     WHERE id = $1 AND sender_id = $2
     RETURNING id AS "_id", receiver_id AS receiver`,
    [messageId, senderId]
  );

  return result.rows[0] || null;
}

module.exports = {
  getMessages,
  deleteMessage
};
