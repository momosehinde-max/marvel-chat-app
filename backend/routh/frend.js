const express = require('express');
const frend = require('../conreola/frend.js');
const midu = require('../midulwer/ather.js');
const router = express.Router();
const message = require('../conreola/message.js');

router.get('/user',midu,frend.user);

router.post('/request/:id',midu,frend.request);

router.get('/reqwest',midu,frend.seerequest);

router.post('/asept/:id',midu,frend.asept);

router.get('/friends',midu,frend.seefrend);

router.get('/messages/:id', midu, message.getMessages);

module.exports = router;

//lokrfgpweolok