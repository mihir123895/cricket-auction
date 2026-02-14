const express = require('express');
const router = express.Router();
const playerController = require('../controllers/playerController');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { validatePlayer, validateMongoId, validateTournamentId } = require('../middleware/validate');
const { uploadPlayerPhoto, uploadCSV } = require('../config/cloudinary');

// Public routes
router.get('/tournament/:tournamentId', validateTournamentId, playerController.getPlayersByTournament);
router.get('/:id', validateMongoId, playerController.getPlayer);
router.get('/:id/stats', validateMongoId, playerController.getPlayerStats);

// Protected routes
router.use(protect);

// Admin routes
router.post('/', authorize('admin'), validatePlayer, playerController.createPlayer);
router.put('/:id', authorize('admin'), validateMongoId, playerController.updatePlayer);
router.delete('/:id', authorize('admin'), validateMongoId, playerController.deletePlayer);

// Bulk operations
router.post(
  '/bulk-upload/:tournamentId',
  authorize('admin'),
  validateTournamentId,
  uploadCSV.single('file'),
  playerController.bulkUpload
);

// Photo upload
router.post(
  '/:id/photo',
  authorize('admin'),
  validateMongoId,
  uploadPlayerPhoto.single('photo'),
  playerController.uploadPhoto
);

// Status update (for auction)
router.put('/:id/status', authorize('admin', 'auctioneer'), validateMongoId, playerController.updateStatus);

module.exports = router;
