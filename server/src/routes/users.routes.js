const { Router } = require('express');
const usersController = require('../controllers/users.controller');
const { validate } = require('../middleware/validate.middleware');

const router = Router();

// POST /api/users — register or re-join (idempotent by user ID)
router.post('/', validate(['id', 'username', 'color']), usersController.createUser);

// GET /api/users/leaderboard — top players
router.get('/leaderboard', usersController.getLeaderboard);

// GET /api/users/:id — fetch a single user
router.get('/:id', usersController.getUser);

// PATCH /api/users/:id — update username or color
router.patch('/:id', usersController.updateUser);

module.exports = router;
