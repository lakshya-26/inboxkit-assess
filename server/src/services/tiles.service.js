const { getDb } = require('../helpers/db.helper');
const { TOTAL_TILES, COOLDOWN_MS } = require('../config/constants');

/**
 * Returns all tiles with their owner information joined.
 * This is the initial snapshot sent on page load.
 */
const getAllTiles = () => {
  const db = getDb();
  return db
    .prepare(
      `SELECT t.id, t.owner_id, t.claimed_at, t.locked_until,
              u.username, u.color
       FROM tiles t
       LEFT JOIN users u ON u.id = t.owner_id
       ORDER BY t.id ASC`
    )
    .all();
};

/**
 * Attempts to claim a tile atomically.
 *
 * Rules:
 *  1. Tile must exist.
 *  2. Tile must be unclaimed (owner_id IS NULL).
 *  3. Tile must not be locked (locked_until <= now).
 *  4. The claiming user must not be on cooldown (last claimed tile's locked_until > now).
 *
 * Returns { success, tile, reason } where reason is set on failure.
 */
const claimTile = (tileId, userId) => {
  const db = getDb();

  if (tileId < 0 || tileId >= TOTAL_TILES) {
    return { success: false, reason: 'INVALID_TILE' };
  }

  const tile = db.prepare('SELECT * FROM tiles WHERE id = ?').get(tileId);
  if (!tile) return { success: false, reason: 'NOT_FOUND' };

  const now = Date.now();

  if (tile.owner_id !== null) {
    return { success: false, reason: 'ALREADY_CLAIMED', tile };
  }

  if (tile.locked_until && tile.locked_until > now) {
    return { success: false, reason: 'TILE_LOCKED', retryAfterMs: tile.locked_until - now };
  }

  // Check if this user is on a global cooldown (last claimed tile still locked)
  const onCooldown = db
    .prepare(
      `SELECT locked_until FROM tiles
       WHERE owner_id = ? AND locked_until > ?
       ORDER BY locked_until DESC
       LIMIT 1`
    )
    .get(userId, now);

  if (onCooldown) {
    return {
      success: false,
      reason: 'USER_COOLDOWN',
      retryAfterMs: onCooldown.locked_until - now,
    };
  }

  const lockedUntil = now + COOLDOWN_MS;

  // Atomic claim — only succeeds if tile is still unclaimed at write time
  const result = db
    .prepare(
      `UPDATE tiles
       SET owner_id = ?, claimed_at = ?, locked_until = ?
       WHERE id = ? AND owner_id IS NULL`
    )
    .run(userId, now, lockedUntil, tileId);

  if (result.changes === 0) {
    return { success: false, reason: 'RACE_CONDITION' };
  }

  // Increment owner score
  db.prepare('UPDATE users SET score = score + 1, last_seen = ? WHERE id = ?').run(now, userId);

  const updatedTile = db
    .prepare(
      `SELECT t.id, t.owner_id, t.claimed_at, t.locked_until,
              u.username, u.color
       FROM tiles t
       LEFT JOIN users u ON u.id = t.owner_id
       WHERE t.id = ?`
    )
    .get(tileId);

  return { success: true, tile: updatedTile };
};

/**
 * Returns aggregate stats for the board.
 */
const getStats = () => {
  const db = getDb();
  const { claimed } = db
    .prepare('SELECT COUNT(*) as claimed FROM tiles WHERE owner_id IS NOT NULL')
    .get();
  const { total } = db.prepare('SELECT COUNT(*) as total FROM tiles').get();
  return { total, claimed, unclaimed: total - claimed };
};

module.exports = { getAllTiles, claimTile, getStats };
