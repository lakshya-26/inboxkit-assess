const usersService = require('../services/users.service');
const {
  sendSuccess,
  sendCreated,
  sendNotFound,
  sendBadRequest,
  sendConflict,
} = require('../helpers/response.helper');

const createUser = (req, res, next) => {
  try {
    const { id, username, color } = req.body;

    if (!id || !username || !color) {
      return sendBadRequest(res, 'id, username, and color are required');
    }

    const user = usersService.createUser(id, username, color);
    return sendCreated(res, { user });
  } catch (err) {
    if (err.statusCode === 409) return sendConflict(res, err.message);
    next(err);
  }
};

const getUser = (req, res, next) => {
  try {
    const user = usersService.getUserById(req.params.id);
    if (!user) return sendNotFound(res, 'User not found');
    return sendSuccess(res, { user });
  } catch (err) {
    next(err);
  }
};

const getLeaderboard = (req, res, next) => {
  try {
    const users = usersService.getLeaderboard();
    return sendSuccess(res, { users });
  } catch (err) {
    next(err);
  }
};

const updateUser = (req, res, next) => {
  try {
    const updated = usersService.updateUser(req.params.id, req.body);
    if (!updated) return sendNotFound(res, 'User not found');
    return sendSuccess(res, { user: updated });
  } catch (err) {
    next(err);
  }
};

module.exports = { createUser, getUser, getLeaderboard, updateUser };
