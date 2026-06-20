require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { CLIENT_URL, NODE_ENV } = require('./config/constants');
const { apiLimiter } = require('./middleware/rateLimit.middleware');
const { errorHandler } = require('./middleware/error.middleware');
const tilesRoutes = require('./routes/tiles.routes');
const usersRoutes = require('./routes/users.routes');

const app = express();

// Security headers
app.use(helmet());

// CORS — allow only the frontend origin
app.use(
  cors({
    origin: CLIENT_URL,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  })
);

// Request logging (skip in test environments)
if (NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Global rate limiting
app.use('/api', apiLimiter);

// Routes
app.use('/api/tiles', tilesRoutes);
app.use('/api/users', usersRoutes);

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: Date.now() }));

// 404 catch-all
app.use((req, res) => res.status(404).json({ success: false, error: 'Route not found' }));

// Global error handler (must be last)
app.use(errorHandler);

module.exports = app;
