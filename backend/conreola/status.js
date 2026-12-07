const crypto = require('crypto');
const { pool } = require('../db/pool');

async function createStatus(req, res) {
  if (!req.file) {
    return res.status(400).json({
      message: 'Please select a photo or video'
    });
  }

  const mediaUrl = `/uploads/${req.file.filename}`;
  const mediaType = req.file.mimetype.startsWith('image/') ? 'image' : 'video';
  const result = await pool.query(
    `INSERT INTO statuses (id, user_id, media_url, media_type, created_at, expires_at)
     VALUES ($1, $2, $3, $4, NOW(), NOW() + INTERVAL '24 hours')
     RETURNING id AS "_id", user_id AS "user", media_url AS "mediaUrl",
               media_type AS "mediaType", created_at AS "createdAt",
               expires_at AS "expiresAt", version AS "__v"`,
    [crypto.randomBytes(12).toString('hex'), req.user, mediaUrl, mediaType]
  );

  return res.status(201).json({
    message: 'Status posted successfully',
    status: result.rows[0]
  });
}

async function getStatuses(req, res) {
  const result = await pool.query(
    `SELECT s.id AS "_id", s.media_url AS "mediaUrl",
            s.media_type AS "mediaType", s.created_at AS "createdAt",
            s.expires_at AS "expiresAt", s.version AS "__v",
            json_build_object(
              '_id', u.id,
              'name', u.name,
              'profileImage', u.profile_image
            ) AS "user"
     FROM statuses AS s
     JOIN users AS u ON u.id = s.user_id
     WHERE s.expires_at > NOW()
     ORDER BY s.created_at DESC, s.id ASC`
  );

  return res.json({
    statuses: result.rows
  });
}

module.exports = {
  createStatus,
  getStatuses
};
