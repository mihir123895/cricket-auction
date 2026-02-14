const express = require('express');
const router = express.Router();
const statsController = require('../controllers/statsController');
const { validateTournamentId, validateMongoId } = require('../middleware/validate');

// All stats routes are public

// Tournament stats
router.get('/tournament/:tournamentId/overview', validateTournamentId, statsController.getTournamentOverview);
router.get('/tournament/:tournamentId/batting', validateTournamentId, statsController.getBattingStats);
router.get('/tournament/:tournamentId/bowling', validateTournamentId, statsController.getBowlingStats);
router.get('/tournament/:tournamentId/fielding', validateTournamentId, statsController.getFieldingStats);
router.get('/tournament/:tournamentId/team/:teamId', statsController.getTeamStats);

// Player stats
router.get('/player/:id/career', validateMongoId, statsController.getPlayerCareerStats);
router.get('/player/:id/match-history', validateMongoId, statsController.getPlayerMatchHistory);

// Leaderboards
router.get('/tournament/:tournamentId/leaderboard/:type', validateTournamentId, statsController.getLeaderboard);

module.exports = router;
