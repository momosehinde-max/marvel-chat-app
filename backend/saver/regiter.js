
const mongos = require('mongoose');

const marv = mongos.Schema({

  name: {
    type: String,
    required: true
  },

  number: {
    type: String,
    required: true
  },

  pine: {
    type: String,
    required: true
  },

  profileImage: {
    type: String,
    default: ''
  },

  friends: [
    {
      type: mongos.Schema.Types.ObjectId,
      ref: 'save'
    }
  ],

  friendRequests: [
    {
      type: mongos.Schema.Types.ObjectId,
      ref: 'save'
    }
  ]

});

module.exports = mongos.model('save', marv);
