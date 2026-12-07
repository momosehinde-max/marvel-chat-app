const fs = require('fs');
const path = require('path');

const uploadsDirectory = path.resolve(
  __dirname,
  process.env.UPLOADS_DIR || 'uploads'
);

fs.mkdirSync(uploadsDirectory, { recursive: true });

module.exports = uploadsDirectory;
