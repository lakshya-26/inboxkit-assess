require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');

const app = require('./src/app');
const { PORT, CLIENT_URL } = require('./src/config/constants');
const { registerSocketHandlers } = require('./src/socket/socket.handler');
const { getDb } = require('./src/helpers/db.helper');

// Initialise DB (creates schema + seeds tiles) before accepting connections
getDb();

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: CLIENT_URL,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  // Prefer WebSocket transport, fall back to polling
  transports: ['websocket', 'polling'],
});

registerSocketHandlers(io);

server.listen(PORT, () => {
  console.log(`[Server] Running on http://localhost:${PORT}`);
  console.log(`[Server] Accepting WebSocket connections`);
  console.log(`[Server] CORS origin: ${CLIENT_URL}`);
});
