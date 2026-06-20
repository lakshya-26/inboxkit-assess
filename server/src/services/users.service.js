const { getDb } = require('../helpers/db.helper');
const { LEADERBOARD_LIMIT } = require('../config/constants');

/**
 * Creates a new user or returns the existing one if username is already taken.
 * Color is stored with the user for consistent tile rendering.
 */
const createUser = (id, username, color) => {
  const db = getDb();

  const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (existing) {
    db.prepare('UPDATE users SET last_seen = ? WHERE id = ?').run(Date.now(), id);
    return existing;
  }

  const usernameConflict = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (usernameConflict) {
    const err = new Error('Username already taken');
    err.statusCode = 409;
    err.expose = true;
    throw err;
  }

  db.prepare(
    'INSERT INTO users (id, username, color, score, created_at, last_seen) VALUES (?, ?, ?, 0, ?, ?)'
  ).run(id, username, color, Date.now(), Date.now());

  return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
};

/**
 * Fetches a user by ID and updates last_seen timestamp.
 */
const getUserById = (id) => {
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (user) {
    db.prepare('UPDATE users SET last_seen = ? WHERE id = ?').run(Date.now(), id);
  }
  return user;
};

/**
 * Returns top N users sorted by score descending.
 * Includes tile count for each user.
 */
const getLeaderboard = () => {
  const db = getDb();
  return db
    .prepare(
      `SELECT u.id, u.username, u.color, u.score,
              COUNT(t.id) AS tile_count
       FROM users u
       LEFT JOIN tiles t ON t.owner_id = u.id
       GROUP BY u.id
       ORDER BY tile_count DESC, u.score DESC
       LIMIT ?`
    )
    .all(LEADERBOARD_LIMIT);
};

/**
 * Updates username and/or color for an existing user.
 */
const updateUser = (id, fields) => {
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!user) return null;

  const username = fields.username || user.username;
  const color = fields.color || user.color;

  db.prepare('UPDATE users SET username = ?, color = ?, last_seen = ? WHERE id = ?').run(
    username,
    color,
    Date.now(),
    id
  );

  return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
};

module.exports = { createUser, getUserById, getLeaderboard, updateUser };
