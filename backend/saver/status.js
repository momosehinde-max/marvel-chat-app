
const mongoose = require('mongoose');

const statusSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'save',
    required: true
  },

  mediaUrl: {
    type: String,
    required: true
  },

  mediaType: {
    type: String,
    required: true
  },

  createdAt: {
    type: Date,
    default: Date.now
  },

  expiresAt: {
    type: Date,
    required: true,
    index: { expires: 0 }
  }
});

module.exports = mongoose.model('Status', statusSchema);
