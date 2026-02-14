const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');
const { validateMongoId } = require('../middleware/validate');

// All routes require authentication
router.use(protect);

// Admin only routes
router.get('/', authorize('admin'), userController.getAllUsers);
router.get('/:id', authorize('admin'), validateMongoId, userController.getUser);
router.put('/:id', authorize('admin'), validateMongoId, userController.updateUser);
router.delete('/:id', authorize('admin'), validateMongoId, userController.deleteUser);
router.put('/:id/role', authorize('admin'), validateMongoId, userController.updateUserRole);
router.put('/:id/status', authorize('admin'), validateMongoId, userController.toggleUserStatus);

// Assign user to team/tournament
router.put('/:id/assign-team', authorize('admin'), validateMongoId, userController.assignTeam);
router.put('/:id/assign-tournament', authorize('admin'), validateMongoId, userController.assignTournament);

module.exports = router;
