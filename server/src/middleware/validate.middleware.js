const { sendError } = require('../helpers/response.helper');

/**
 * Validates that required fields are present in req.body.
 * Usage: validate(['username', 'color'])
 */
const validate = (fields) => (req, res, next) => {
  const missing = fields.filter((f) => {
    const val = req.body[f];
    return val === undefined || val === null || val === '';
  });

  if (missing.length > 0) {
    return sendError(res, `Missing required fields: ${missing.join(', ')}`, 400);
  }

  next();
};

module.exports = { validate };
