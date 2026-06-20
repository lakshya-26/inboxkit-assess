const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const { TOTAL_TILES } = require('../config/constants');

const DB_PATH = path.resolve(__dirname, '../../data/grid.db');
const SCHEMA_PATH = path.resolve(__dirname, '../db/schema.sql');

let _db = null;

/**
 * Returns the singleton DB connection.
 * Creates the data directory and applies schema on first call.
 */
function getDb() {
  if (_db) return _db;

  const dataDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  _db = new Database(DB_PATH);

  // Enable WAL mode for better concurrent read performance
  _db.pragma('journal_mode = WAL');
  _db.pragma('foreign_keys = ON');

  const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
  _db.exec(schema);

  seedTiles(_db);

  return _db;
}

/**
 * Inserts all tile rows if the table is empty.
 * Uses a single transaction for performance.
 */
function seedTiles(db) {
  const count = db.prepare('SELECT COUNT(*) as cnt FROM tiles').get();
  if (count.cnt >= TOTAL_TILES) return;

  const insert = db.prepare(
    'INSERT OR IGNORE INTO tiles (id, owner_id, claimed_at) VALUES (?, NULL, NULL)'
  );

  const seedAll = db.transaction(() => {
    for (let i = 0; i < TOTAL_TILES; i++) {
      insert.run(i);
    }
  });

  seedAll();
  console.log(`[DB] Seeded ${TOTAL_TILES} tiles.`);
}

module.exports = { getDb };
