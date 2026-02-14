const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');
const { validateTournamentId, validateMongoId } = require('../middleware/validate');

// All report routes require authentication
router.use(protect);

// Players report - all registered players with details
router.get(
  '/players/:tournamentId',
  authorize('admin', 'auctioneer'),
  validateTournamentId,
  reportController.generatePlayersReport
);

// Team squad report - single team's players
router.get(
  '/team/:teamId/squad',
  authorize('admin', 'auctioneer', 'team_owner'),
  validateMongoId,
  reportController.generateTeamSquadReport
);

// All teams squads report
router.get(
  '/tournament/:tournamentId/all-squads',
  authorize('admin', 'auctioneer'),
  validateTournamentId,
  reportController.generateAllSquadsReport
);

// Auction reports
router.get(
  '/auction/:tournamentId',
  authorize('admin', 'auctioneer'),
  validateTournamentId,
  reportController.generateAuctionReport
);

router.get(
  '/auction/:tournamentId/team-wise',
  authorize('admin', 'auctioneer', 'team_owner'),
  validateTournamentId,
  reportController.generateTeamWiseAuctionReport
);

// Match reports
router.get(
  '/match/:matchId/scorecard',
  authorize('admin', 'scorer'),
  validateMongoId,
  reportController.generateMatchScorecard
);

// Tournament reports
router.get(
  '/tournament/:tournamentId/standings',
  authorize('admin'),
  validateTournamentId,
  reportController.generateStandingsReport
);

router.get(
  '/tournament/:tournamentId/stats',
  authorize('admin'),
  validateTournamentId,
  reportController.generateStatsReport
);

router.get(
  '/tournament/:tournamentId/awards',
  authorize('admin'),
  validateTournamentId,
  reportController.generateAwardsReport
);

module.exports = router;
