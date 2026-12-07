const express = require('express');
const path = require('path');
const multer = require('multer');
const uploadsDirectory = require('../uploads-directory');
const midu = require('../midulwer/ather.js');
const sing = require('../conreola/singin.js');
const profile = require('../conreola/profile.js');

const router = express.Router();

const profileUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, callback) => {
      callback(null, uploadsDirectory);
    },
    filename: (req, file, callback) => {
      const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      callback(null, `${uniqueName}${path.extname(file.originalname)}`);
    }
  }),
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, callback) => {
    callback(null, file.mimetype.startsWith('image/'));
  }
});

function handleProfileUpload(req, res, next) {
  profileUpload.single('image')(req, res, (error) => {
    if (error) {
      const tooLarge = error.code === 'LIMIT_FILE_SIZE';
      return res.status(tooLarge ? 413 : 400).json({
        message: tooLarge
          ? 'Profile images must be 5 MB or smaller.'
          : 'Unable to upload this profile image.'
      });
    }

    next();
  });
}

router.get(['/', '/index'], (req, res) => {
  res.sendFile(
    path.join(__dirname, '..', '..', 'front_end', 'entring.html')
  );
});

router.post('/register', sing.register);

router.post('/login', sing.login);

router.get('/profile', midu, profile.getProfile);

router.post(
  '/profile/image',
  midu,
  handleProfileUpload,
  profile.updateProfileImage
);

module.exports = router;
