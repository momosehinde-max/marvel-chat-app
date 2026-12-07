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

module.exports = {
  getMessages
};
