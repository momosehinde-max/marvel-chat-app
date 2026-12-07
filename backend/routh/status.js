
const express = require('express');
const multer = require('multer');
const path = require('path');
const uploadsDirectory = require('../uploads-directory');

const midu = require('../midulwer/ather.js');
const { createStatus,getStatuses } = require('../conreola/status.js');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDirectory);
  },

  filename: (req, file, cb) => {
    const uniqueName =
      Date.now() + '-' + Math.round(Math.random() * 1e9);

    cb(null, uniqueName + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 200 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype.startsWith('image/') ||
      file.mimetype.startsWith('video/')
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only images and videos are allowed'));
    }
  }
});

router.post(
  '/status',
  midu,
  upload.single('status'),
  createStatus
);

router.get('/statuses', midu, getStatuses);

module.exports = router;
