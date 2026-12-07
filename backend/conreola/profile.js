const { pool } = require('../db/pool');

async function getProfile(req, res) {
  const result = await pool.query(
    'SELECT name, profile_image FROM users WHERE id = $1',
    [req.user]
  );
  const user = result.rows[0];

  if (!user) {
    return res.status(404).json({
      message: 'User not found.'
    });
  }

  return res.json({
    profile: {
      name: user.name,
      profileImage: user.profile_image || ''
    }
  });
}

async function updateProfileImage(req, res) {
  if (!req.file) {
    return res.status(400).json({
      message: 'Please choose an image file.'
    });
  }

  const profileImage = `/uploads/${req.file.filename}`;
  const result = await pool.query(
    `UPDATE users
     SET profile_image = $1
     WHERE id = $2
     RETURNING name, profile_image`,
    [profileImage, req.user]
  );
  const user = result.rows[0];

  if (!user) {
    return res.status(404).json({
      message: 'User not found.'
    });
  }

  return res.json({
    message: 'Profile photo updated.',
    profile: {
      name: user.name,
      profileImage: user.profile_image
    }
  });
}

module.exports = {
  getProfile,
  updateProfileImage
};
