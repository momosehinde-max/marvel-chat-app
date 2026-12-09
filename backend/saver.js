require('dotenv').config();

const express = require('express');
const { Server } = require('socket.io');
const cors = require('cors');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const { pool, connectDatabase } = require('./db/pool');
const { getJwtSecret } = require('./config');
const uploadsDirectory = require('./uploads-directory');
const messageController = require('./conreola/message');
const routea = require('./routh/acunt');
const routeb = require('./routh/frend');
const routec = require('./routh/status');

const app = express();

const allowedOrigins = [
  'http://localhost:3500',
  'http://127.0.0.1:3500',
  'https://marvel-chat-app-frontend.vercel.app'
];

const corsOptions = {
  origin: (origin, callback) => {
    console.log('CORS request from:', origin);

    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, false);
    }
  },
  methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'front_end')));
app.use('/uploads', express.static(uploadsDirectory));
app.use('/cssfol', express.static(path.join(__dirname, '..', 'front_end', 'cssfol')));
app.use('/jsfol', express.static(path.join(__dirname, '..', 'front_end', 'jsfol')));
app.get('/', (req, res) => res.redirect('/entring.html'));
app.use(routea, routeb, routec);

const server = http.createServer(app);
const io = new Server(server, {
  cors: corsOptions
});

const users = new Map();

io.use((socket, next) => {
  const token = socket.handshake.auth && socket.handshake.auth.token;
  if (!token) {
    return next(new Error('Authentication required.'));
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (!decoded || typeof decoded.id !== 'string') {
      return next(new Error('Invalid or expired token.'));
    }

    socket.userId = decoded.id;
    return next();
  } catch (error) {
    return next(new Error('Invalid or expired token.'));
  }
});

io.on('connection', (socket) => {
  if (!users.has(socket.userId)) {
    users.set(socket.userId, new Set());
    io.emit('user-status', {
      userId: socket.userId,
      status: 'online'
    });
  }

  users.get(socket.userId).add(socket);
  socket.emit('online-users', [...users.keys()]);

  socket.on('message', async (data, acknowledge) => {
    const friendId = data && data.friendId;
    const message = data && data.message;

    if (typeof friendId !== 'string' || typeof message !== 'string' || !message.trim()) {
      if (typeof acknowledge === 'function') {
        acknowledge({ message: 'A recipient and message are required.' });
      }
      return;
    }

    try {
      const friendship = await pool.query(
        `SELECT 1
         FROM friendships
         WHERE user_id = $1 AND friend_id = $2
         LIMIT 1`,
        [socket.userId, friendId]
      );

      if (friendship.rowCount === 0) {
        if (typeof acknowledge === 'function') {
          acknowledge({ message: 'You can only message friends.' });
        }
        return;
      }

      const saved = await pool.query(
        `INSERT INTO messages (id, sender_id, receiver_id, message, created_at)
         VALUES ($1, $2, $3, $4, NOW())
         RETURNING id AS "_id", sender_id AS sender, receiver_id AS receiver,
                   message, created_at AS "createdAt"`,
        [crypto.randomBytes(12).toString('hex'), socket.userId, friendId, message]
      );

      if (typeof acknowledge === 'function') {
        acknowledge({ message: 'Message saved.', id: saved.rows[0]._id });
      }

      const friendSockets = users.get(friendId);
      if (friendSockets) {
        friendSockets.forEach((friendSocket) => {
          friendSocket.emit('message', {
            id: saved.rows[0]._id,
            senderId: socket.userId,
            message
          });
        });
      }
    } catch (error) {
      console.error('Unable to save socket message:', error);
      if (typeof acknowledge === 'function') {
        acknowledge({ message: 'Message could not be saved.' });
      }
    }
  });

  socket.on('delete-message', async (data, acknowledge) => {
    const messageId = data && data.messageId;

    if (typeof messageId !== 'string' || !messageId) {
      if (typeof acknowledge === 'function') {
        acknowledge({ message: 'A message is required.' });
      }
      return;
    }

    try {
      const deletedMessage = await messageController.deleteMessage(
        socket.userId,
        messageId
      );

      if (!deletedMessage) {
        if (typeof acknowledge === 'function') {
          acknowledge({ message: 'Message not found or cannot be deleted.' });
        }
        return;
      }

      if (typeof acknowledge === 'function') {
        acknowledge({ message: 'Message deleted.', id: deletedMessage._id });
      }

      const friendSockets = users.get(deletedMessage.receiver);
      if (friendSockets) {
        friendSockets.forEach((friendSocket) => {
          friendSocket.emit('message-deleted', { id: deletedMessage._id });
        });
      }
    } catch (error) {
      console.error('Unable to delete socket message:', error);
      if (typeof acknowledge === 'function') {
        acknowledge({ message: 'Message could not be deleted.' });
      }
    }
  });

  socket.on('disconnect', () => {
    const userSockets = users.get(socket.userId);
    if (!userSockets) {
      return;
    }

    userSockets.delete(socket);
    if (userSockets.size === 0) {
      users.delete(socket.userId);
      io.emit('user-status', {
        userId: socket.userId,
        status: 'offline'
      });
    }
  });
});

async function startServer() {
  getJwtSecret();
  await connectDatabase();

  const port = Number(process.env.PORT) || 3500;
  server.listen(port, () => {
    console.log(`server running on port ${port}`);
  });
}

startServer().catch(async (error) => {
  console.error('Unable to start the backend:', error);
  await pool.end();
  process.exitCode = 1;
});

