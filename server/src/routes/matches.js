const express = require('express');
const router = express.Router();
const matchController = require('../controllers/matchController');
const { protect, authorize, optionalAuth, scorerAuth } = require('../middleware/auth');
const { validateMatch, validateMongoId, validateTournamentId } = require('../middleware/validate');

// Public routes
router.get('/tournament/:tournamentId', validateTournamentId, matchController.getMatchesByTournament);
router.get('/:id', validateMongoId, matchController.getMatch);
router.get('/:id/scorecard', validateMongoId, matchController.getScorecard);
router.get('/:id/live', validateMongoId, matchController.getLiveScore);

// Protected routes
router.use(protect);

// Admin routes
router.post('/', authorize('admin'), validateMatch, matchController.createMatch);
router.put('/:id', authorize('admin'), validateMongoId, matchController.updateMatch);
router.delete('/:id', authorize('admin'), validateMongoId, matchController.deleteMatch);

// Toss
router.post('/:id/toss', authorize('admin', 'scorer', 'auctioneer'), validateMongoId, matchController.conductToss);

// Playing XI
router.put('/:id/playing-xi', authorize('admin', 'scorer', 'auctioneer'), validateMongoId, matchController.setPlayingXI);

// Start match
router.post('/:id/start', authorize('admin', 'auctioneer', 'scorer'), validateMongoId, matchController.startMatch);

// Match result override
router.put('/:id/result', authorize('admin'), validateMongoId, matchController.setResult);

// Man of the match
router.put('/:id/mom', authorize('admin', 'scorer', 'auctioneer'), validateMongoId, matchController.setManOfTheMatch);

// Abandon match
router.put('/:id/abandon', authorize('admin'), validateMongoId, matchController.abandonMatch);

module.exports = router;
