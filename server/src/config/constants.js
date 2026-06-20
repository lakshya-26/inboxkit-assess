require('dotenv').config();

const GRID_COLS = parseInt(process.env.GRID_COLS, 10) || 40;
const GRID_ROWS = parseInt(process.env.GRID_ROWS, 10) || 40;

module.exports = {
  PORT: parseInt(process.env.PORT, 10) || 3001,
  NODE_ENV: process.env.NODE_ENV || 'development',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  COOLDOWN_MS: parseInt(process.env.COOLDOWN_MS, 10) || 3000,
  GRID_COLS,
  GRID_ROWS,
  TOTAL_TILES: GRID_COLS * GRID_ROWS,
  LEADERBOARD_LIMIT: 10,
};
