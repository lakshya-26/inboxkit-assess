const { sendError } = require('../helpers/response.helper');

/**
 * Global error handler — catches anything thrown from controllers.
 * Must have 4 parameters for Express to recognise it as an error handler.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  console.error('[ERROR]', err.message, err.stack);

  const statusCode = err.statusCode || 500;
  const message = err.expose ? err.message : 'Internal server error';

  return sendError(res, message, statusCode);
};

module.exports = { errorHandler };
