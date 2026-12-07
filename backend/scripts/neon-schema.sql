CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  number TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  profile_image TEXT NOT NULL DEFAULT '',
  version INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS users_number_idx ON users (number);

CREATE TABLE IF NOT EXISTS friendships (
  user_id TEXT NOT NULL REFERENCES users (id),
  friend_id TEXT NOT NULL REFERENCES users (id),
  created_at TIMESTAMPTZ,
  position INTEGER NOT NULL,
  PRIMARY KEY (user_id, friend_id),
  UNIQUE (user_id, position),
  CHECK (user_id <> friend_id)
);

CREATE TABLE IF NOT EXISTS friend_requests (
  sender_id TEXT NOT NULL REFERENCES users (id),
  receiver_id TEXT NOT NULL REFERENCES users (id),
  created_at TIMESTAMPTZ,
  position INTEGER NOT NULL,
  PRIMARY KEY (sender_id, receiver_id),
  UNIQUE (receiver_id, position),
  CHECK (sender_id <> receiver_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL REFERENCES users (id),
  receiver_id TEXT NOT NULL REFERENCES users (id),
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  version INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS messages_conversation_created_idx
  ON messages (sender_id, receiver_id, created_at);

CREATE TABLE IF NOT EXISTS statuses (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users (id),
  media_url TEXT NOT NULL,
  media_type TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  version INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS statuses_expires_at_idx ON statuses (expires_at);
