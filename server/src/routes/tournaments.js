const express = require('express');
const router = express.Router();
const tournamentController = require('../controllers/tournamentController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { validateTournament, validateMongoId } = require('../middleware/validate');
const { uploadTournamentBanner } = require('../config/cloudinary');

// Public routes (with optional auth for enhanced features)
router.get('/', optionalAuth, tournamentController.getAllTournaments);
router.get('/:id', optionalAuth, validateMongoId, tournamentController.getTournament);
router.get('/:id/standings', validateMongoId, tournamentController.getStandings);
router.get('/:id/stats', validateMongoId, tournamentController.getTournamentStats);
router.get('/:id/awards', validateMongoId, tournamentController.getAwards);

// Protected routes
router.use(protect);

// Admin only routes
router.post('/', authorize('admin'), validateTournament, tournamentController.createTournament);
router.put('/:id', authorize('admin'), validateMongoId, tournamentController.updateTournament);
router.delete('/:id', authorize('admin'), validateMongoId, tournamentController.deleteTournament);

// Tournament lifecycle
router.put('/:id/status', authorize('admin'), validateMongoId, tournamentController.updateStatus);
router.put('/:id/lock/:stage', authorize('admin'), validateMongoId, tournamentController.lockStage);

// Banner upload
router.post(
  '/:id/banner',
  authorize('admin'),
  validateMongoId,
  uploadTournamentBanner.single('banner'),
  tournamentController.uploadBanner
);

// Awards management
router.put('/:id/awards', authorize('admin'), validateMongoId, tournamentController.updateAwards);

module.exports = router;
