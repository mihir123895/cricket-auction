const express = require('express');
const router = express.Router();
const teamController = require('../controllers/teamController');
const { protect, authorize, optionalAuth, teamOwnerAuth } = require('../middleware/auth');
const { validateTeam, validateMongoId, validateTournamentId } = require('../middleware/validate');
const { uploadTeamLogo } = require('../config/cloudinary');

// Public routes
router.get('/tournament/:tournamentId', validateTournamentId, teamController.getTeamsByTournament);
router.get('/:id', validateMongoId, teamController.getTeam);
router.get('/:id/squad', validateMongoId, teamController.getTeamSquad);

// Protected routes
router.use(protect);

// Admin routes
router.post('/', authorize('admin'), validateTeam, teamController.createTeam);
router.put('/:id', authorize('admin'), validateMongoId, teamController.updateTeam);
router.delete('/:id', authorize('admin'), validateMongoId, teamController.deleteTeam);
router.put('/:id/lock', authorize('admin'), validateMongoId, teamController.lockTeam);

// Logo upload (admin or team owner)
router.post(
  '/:id/logo',
  authorize('admin', 'team_owner'),
  validateMongoId,
  uploadTeamLogo.single('logo'),
  teamController.uploadLogo
);

// Team owner routes
router.put('/:id/captain', authorize('admin', 'team_owner'), validateMongoId, teamController.setCaptain);

module.exports = router;
