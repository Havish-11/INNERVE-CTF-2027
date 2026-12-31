-- D1 database schema for The Lucky Wheel.
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  balance INTEGER NOT NULL DEFAULT 1000,
  role TEXT NOT NULL DEFAULT 'user'
);

CREATE TABLE IF NOT EXISTS promo_codes (
  user_id INTEGER NOT NULL REFERENCES users(id),
  code TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  used_at INTEGER,
  PRIMARY KEY (user_id)
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);