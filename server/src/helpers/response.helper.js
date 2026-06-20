/**
 * Standardised API response helpers.
 * Keep all response shapes consistent across controllers.
 */

const sendSuccess = (res, data, statusCode = 200) => {
  return res.status(statusCode).json({ success: true, data });
};

const sendCreated = (res, data) => sendSuccess(res, data, 201);

const sendError = (res, message, statusCode = 500, details = null) => {
  const body = { success: false, error: message };
  if (details) body.details = details;
  return res.status(statusCode).json(body);
};

const sendNotFound = (res, message = 'Not found') => sendError(res, message, 404);

const sendConflict = (res, message = 'Conflict') => sendError(res, message, 409);

const sendBadRequest = (res, message = 'Bad request') => sendError(res, message, 400);

const sendUnauthorized = (res, message = 'Unauthorized') => sendError(res, message, 401);

const sendTooManyRequests = (res, message = 'Too many requests', retryAfterMs = 0) => {
  const body = { success: false, error: message };
  if (retryAfterMs > 0) body.retryAfterMs = retryAfterMs;
  return res.status(429).json(body);
};

module.exports = {
  sendSuccess,
  sendCreated,
  sendError,
  sendNotFound,
  sendConflict,
  sendBadRequest,
  sendUnauthorized,
  sendTooManyRequests,
};
