const rateLimit = require('express-rate-limit');
const { sendTooManyRequests } = require('../helpers/response.helper');

/**
 * Light rate limiter applied to the claim endpoint.
 * Prevents a single IP from spamming tile claims via HTTP.
 * The per-user cooldown is enforced separately at the service layer.
 */
const claimLimiter = rateLimit({
  windowMs: 1000,   // 1-second window
  max: 10,          // 10 claim attempts per second per IP
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => sendTooManyRequests(res, 'Too many requests, slow down.', 1000),
});

/**
 * General API rate limiter applied globally.
 */
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,  // 1-minute window
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => sendTooManyRequests(res, 'Too many requests.'),
});

module.exports = { claimLimiter, apiLimiter };
