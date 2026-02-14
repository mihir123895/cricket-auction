const { body, param, query, validationResult } = require('express-validator');

// Handle validation results
const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg
      }))
    });
  }
  next();
};

// Auth validations
const validateRegister = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role')
    .optional()
    .isIn(['admin', 'auctioneer', 'team_owner', 'scorer', 'viewer'])
    .withMessage('Invalid role'),
  handleValidation
];

const validateLogin = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required'),
  handleValidation
];

// Tournament validations
const validateTournament = [
  body('name')
    .trim()
    .notEmpty().withMessage('Tournament name is required')
    .isLength({ max: 200 }).withMessage('Name cannot exceed 200 characters'),
  body('season')
    .trim()
    .notEmpty().withMessage('Season is required'),
  body('startDate')
    .notEmpty().withMessage('Start date is required')
    .isISO8601().withMessage('Invalid date format'),
  body('config.numberOfTeams')
    .notEmpty().withMessage('Number of teams is required')
    .isInt({ min: 2, max: 16 }).withMessage('Number of teams must be between 2 and 16'),
  body('config.budgetPerTeam')
    .optional()
    .isNumeric().withMessage('Budget must be a number'),
  body('config.matchFormat')
    .optional()
    .isIn(['T10', 'T20', 'ODI', 'custom']).withMessage('Invalid match format'),
  handleValidation
];

// Team validations
const validateTeam = [
  body('name')
    .trim()
    .notEmpty().withMessage('Team name is required')
    .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters'),
  body('shortName')
    .trim()
    .notEmpty().withMessage('Short name is required')
    .isLength({ max: 5 }).withMessage('Short name cannot exceed 5 characters'),
  body('tournament')
    .notEmpty().withMessage('Tournament ID is required')
    .isMongoId().withMessage('Invalid tournament ID'),
  handleValidation
];

// Player validations
const validatePlayer = [
  body('name')
    .trim()
    .notEmpty().withMessage('Player name is required')
    .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters'),
  body('tournament')
    .notEmpty().withMessage('Tournament ID is required')
    .isMongoId().withMessage('Invalid tournament ID'),
  body('role')
    .notEmpty().withMessage('Player role is required')
    .isIn(['BAT', 'BOWL', 'AR', 'WK']).withMessage('Invalid player role'),
  body('location')
    .optional()
    .isLength({ max: 100 }).withMessage('Location cannot exceed 100 characters'),
  body('basePrice')
    .notEmpty().withMessage('Base price is required')
    .isNumeric().withMessage('Base price must be a number'),
  handleValidation
];

// Match validations
const validateMatch = [
  body('tournament')
    .notEmpty().withMessage('Tournament ID is required')
    .isMongoId().withMessage('Invalid tournament ID'),
  body('team1')
    .notEmpty().withMessage('Team 1 is required')
    .isMongoId().withMessage('Invalid team ID'),
  body('team2')
    .notEmpty().withMessage('Team 2 is required')
    .isMongoId().withMessage('Invalid team ID'),
  body('scheduledDate')
    .notEmpty().withMessage('Scheduled date is required')
    .isISO8601().withMessage('Invalid date format'),
  body('overs')
    .notEmpty().withMessage('Overs is required')
    .isInt({ min: 1, max: 50 }).withMessage('Overs must be between 1 and 50'),
  handleValidation
];

// Bid validation
const validateBid = [
  body('teamId')
    .notEmpty().withMessage('Team ID is required')
    .isMongoId().withMessage('Invalid team ID'),
  body('amount')
    .notEmpty().withMessage('Bid amount is required')
    .isNumeric().withMessage('Bid amount must be a number')
    .custom((value) => value > 0).withMessage('Bid amount must be positive'),
  handleValidation
];

// Ball scoring validation
const validateBall = [
  body('matchId')
    .notEmpty().withMessage('Match ID is required')
    .isMongoId().withMessage('Invalid match ID'),
  body('runs')
    .optional()
    .isInt({ min: 0, max: 6 }).withMessage('Runs must be between 0 and 6'),
  body('extras.type')
    .optional()
    .isIn(['none', 'wide', 'noball', 'bye', 'legbye', 'penalty']).withMessage('Invalid extra type'),
  handleValidation
];

// Param validations
const validateMongoId = [
  param('id')
    .isMongoId().withMessage('Invalid ID format'),
  handleValidation
];

const validateTournamentId = [
  param('tournamentId')
    .isMongoId().withMessage('Invalid tournament ID format'),
  handleValidation
];

module.exports = {
  handleValidation,
  validateRegister,
  validateLogin,
  validateTournament,
  validateTeam,
  validatePlayer,
  validateMatch,
  validateBid,
  validateBall,
  validateMongoId,
  validateTournamentId
};
