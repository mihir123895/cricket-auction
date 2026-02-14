const express = require('express');
const router = express.Router();
const scoringController = require('../controllers/scoringController');
const { protect, authorize, scorerAuth } = require('../middleware/auth');
const { validateMongoId, validateBall } = require('../middleware/validate');

// All scoring routes require authentication
router.use(protect);

// Set opening batsmen and bowler
router.post(
  '/:matchId/setup-innings',
  authorize('admin', 'scorer'),
  validateMongoId,
  scoringController.setupInnings
);

// Record ball
router.post(
  '/:matchId/ball',
  authorize('admin', 'scorer'),
  scoringController.recordBall
);

// Record wicket
router.post(
  '/:matchId/wicket',
  authorize('admin', 'scorer'),
  scoringController.recordWicket
);

// Change batsman
router.post(
  '/:matchId/new-batsman',
  authorize('admin', 'scorer'),
  scoringController.newBatsman
);

// Change bowler
router.post(
  '/:matchId/change-bowler',
  authorize('admin', 'scorer'),
  scoringController.changeBowler
);

// End over
router.post(
  '/:matchId/end-over',
  authorize('admin', 'scorer'),
  scoringController.endOver
);

// End innings
router.post(
  '/:matchId/end-innings',
  authorize('admin', 'scorer'),
  scoringController.endInnings
);

// Undo last ball
router.post(
  '/:matchId/undo',
  authorize('admin', 'scorer'),
  scoringController.undoLastBall
);

// Retire batsman
router.post(
  '/:matchId/retire',
  authorize('admin', 'scorer'),
  scoringController.retireBatsman
);

// Manually set striker/non-striker
router.post(
  '/:matchId/set-strike',
  authorize('admin', 'scorer'),
  scoringController.setStrike
);

// Best batsman override
router.post(
  '/:matchId/best-batsman',
  authorize('admin', 'scorer'),
  scoringController.setBestBatsman
);

router.delete(
  '/:matchId/best-batsman',
  authorize('admin', 'scorer'),
  scoringController.clearBestBatsman
);

module.exports = router;
