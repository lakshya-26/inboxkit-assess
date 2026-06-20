-- Users table: stores identity, display color, and accumulated score
CREATE TABLE IF NOT EXISTS users (
  id          TEXT PRIMARY KEY,
  username    TEXT NOT NULL UNIQUE,
  color       TEXT NOT NULL DEFAULT '#6366f1',
  score       INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000),
  last_seen   INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
);

-- Tiles table: one row per cell in the grid
-- locked_until supports per-user cooldown (server-enforced)
CREATE TABLE IF NOT EXISTS tiles (
  id          INTEGER PRIMARY KEY,   -- 0-indexed: row * COLS + col
  owner_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
  claimed_at  INTEGER,
  locked_until INTEGER DEFAULT 0     -- epoch ms; tile is locked until this time
);

-- Sessions: maps socket/session IDs to user IDs for real-time tracking
CREATE TABLE IF NOT EXISTS sessions (
  session_id  TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  connected_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now') * 1000)
);

-- Index to speed up leaderboard queries
CREATE INDEX IF NOT EXISTS idx_users_score ON users(score DESC);

-- Index for tile owner lookups
CREATE INDEX IF NOT EXISTS idx_tiles_owner ON tiles(owner_id);
