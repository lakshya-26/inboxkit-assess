const { Router } = require('express');
const tilesController = require('../controllers/tiles.controller');
const { claimLimiter } = require('../middleware/rateLimit.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = Router();

// GET /api/tiles — full board snapshot (initial load)
router.get('/', tilesController.getAllTiles);

// GET /api/tiles/stats — board statistics
router.get('/stats', tilesController.getStats);

// POST /api/tiles/:id/claim — attempt to claim a tile
router.post('/:id/claim', claimLimiter, validate(['userId']), tilesController.claimTile);

module.exports = router;
