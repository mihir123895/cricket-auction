const express = require('express');
const router = express.Router();
const auctionController = require('../controllers/auctionController');
const { protect, authorize, auctioneerAuth, optionalAuth } = require('../middleware/auth');
const { validateMongoId, validateTournamentId, validateBid } = require('../middleware/validate');

// Public routes
router.get('/tournament/:tournamentId', validateTournamentId, auctionController.getAuction);
router.get('/tournament/:tournamentId/status', validateTournamentId, auctionController.getAuctionStatus);
router.get('/tournament/:tournamentId/results', validateTournamentId, auctionController.getAuctionResults);
router.get('/overlay/:tournamentId', validateTournamentId, auctionController.getAuctionOverlay); // Public OBS endpoint

// Protected routes
router.use(protect);

// Admin / Auctioneer routes
router.post(
  '/tournament/:tournamentId/initialize',
  authorize('admin', 'auctioneer'),
  validateTournamentId,
  auctionController.initializeAuction
);

router.put(
  '/tournament/:tournamentId/start',
  authorize('admin', 'auctioneer'),
  validateTournamentId,
  auctionController.startAuction
);

router.put(
  '/tournament/:tournamentId/pause',
  authorize('admin', 'auctioneer'),
  validateTournamentId,
  auctionController.pauseAuction
);

router.put(
  '/tournament/:tournamentId/end',
  authorize('admin', 'auctioneer'),
  validateTournamentId,
  auctionController.endAuction
);

router.post(
  '/tournament/:tournamentId/next-player',
  authorize('admin', 'auctioneer'),
  validateTournamentId,
  auctionController.nextPlayer
);

router.post(
  '/tournament/:tournamentId/bid',
  authorize('admin', 'auctioneer', 'team_owner'),
  validateTournamentId,
  validateBid,
  auctionController.placeBid
);

router.post(
  '/tournament/:tournamentId/auto-bid',
  authorize('admin', 'auctioneer', 'team_owner'),
  validateTournamentId,
  auctionController.placeAutomaticBid
);

router.post(
  '/tournament/:tournamentId/sell',
  authorize('admin', 'auctioneer'),
  validateTournamentId,
  auctionController.sellPlayer
);

router.post(
  '/tournament/:tournamentId/unsold',
  authorize('admin', 'auctioneer'),
  validateTournamentId,
  auctionController.markUnsold
);

router.post(
  '/tournament/:tournamentId/skip',
  authorize('admin', 'auctioneer'),
  validateTournamentId,
  auctionController.skipPlayer
);

// Undo last action
router.post(
  '/tournament/:tournamentId/undo',
  authorize('admin'),
  validateTournamentId,
  auctionController.undoLastAction
);

module.exports = router;
