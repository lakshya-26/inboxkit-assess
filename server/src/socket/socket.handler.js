const tilesService = require('../services/tiles.service');
const usersService = require('../services/users.service');

// In-memory map: socketId → userId
const connectedUsers = new Map();

/**
 * Broadcasts the current online count to all clients.
 */
const broadcastOnlineCount = (io) => {
  const uniqueUsers = new Set(connectedUsers.values());
  io.emit('users:online_count', { count: uniqueUsers.size });
};

/**
 * Registers all Socket.IO event handlers.
 * Called once during server startup with the io instance.
 */
const registerSocketHandlers = (io) => {
  io.on('connection', (socket) => {
    console.log(`[Socket] Connected: ${socket.id}`);

    // Client sends its userId immediately after connecting
    socket.on('user:join', ({ userId }) => {
      if (!userId) return;

      connectedUsers.set(socket.id, userId);
      broadcastOnlineCount(io);

      // Confirm join to the connecting user
      socket.emit('user:joined', { socketId: socket.id, userId });
      console.log(`[Socket] User ${userId} joined (${socket.id})`);
    });

    // Client requests to claim a tile via WebSocket (alternative to HTTP)
    socket.on('tile:claim', async ({ tileId, userId }) => {
      if (tileId === undefined || !userId) return;

      const result = tilesService.claimTile(tileId, userId);

      if (result.success) {
        // Broadcast the claimed tile to all clients (including claimer)
        io.emit('tile:claimed', { tile: result.tile });

        // Broadcast updated leaderboard to all clients
        const leaderboard = usersService.getLeaderboard();
        io.emit('leaderboard:updated', { users: leaderboard });
      } else {
        // Notify only the claiming socket of the rejection
        socket.emit('tile:claim_rejected', {
          tileId,
          reason: result.reason,
          retryAfterMs: result.retryAfterMs || 0,
        });
      }
    });

    socket.on('disconnect', () => {
      connectedUsers.delete(socket.id);
      broadcastOnlineCount(io);
      console.log(`[Socket] Disconnected: ${socket.id}`);
    });
  });
};

module.exports = { registerSocketHandlers };
