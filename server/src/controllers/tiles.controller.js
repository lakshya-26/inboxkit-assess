const tilesService = require('../services/tiles.service');
const {
  sendSuccess,
  sendNotFound,
  sendConflict,
  sendBadRequest,
  sendTooManyRequests,
  sendError,
} = require('../helpers/response.helper');

const getAllTiles = (req, res, next) => {
  try {
    const tiles = tilesService.getAllTiles();
    return sendSuccess(res, { tiles });
  } catch (err) {
    next(err);
  }
};

const claimTile = (req, res, next) => {
  try {
    const tileId = parseInt(req.params.id, 10);
    const { userId } = req.body;

    if (isNaN(tileId)) return sendBadRequest(res, 'Invalid tile ID');
    if (!userId) return sendBadRequest(res, 'userId is required');

    const result = tilesService.claimTile(tileId, userId);

    if (!result.success) {
      switch (result.reason) {
        case 'NOT_FOUND':
        case 'INVALID_TILE':
          return sendNotFound(res, 'Tile not found');
        case 'ALREADY_CLAIMED':
        case 'RACE_CONDITION':
          return sendConflict(res, 'Tile already claimed');
        case 'TILE_LOCKED':
        case 'USER_COOLDOWN':
          return sendTooManyRequests(
            res,
            result.reason === 'USER_COOLDOWN'
              ? 'You must wait before claiming again'
              : 'Tile is temporarily locked',
            result.retryAfterMs
          );
        default:
          return sendError(res, 'Claim failed');
      }
    }

    return sendSuccess(res, { tile: result.tile });
  } catch (err) {
    next(err);
  }
};

const getStats = (req, res, next) => {
  try {
    const stats = tilesService.getStats();
    return sendSuccess(res, { stats });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAllTiles, claimTile, getStats };
