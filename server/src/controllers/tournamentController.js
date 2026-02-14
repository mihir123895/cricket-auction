const Tournament = require('../models/Tournament');
const Team = require('../models/Team');
const Player = require('../models/Player');
const Match = require('../models/Match');
const { asyncHandler } = require('../middleware/errorHandler');
const { deleteImage, getPublicIdFromUrl } = require('../config/cloudinary');

// @desc    Get all tournaments
// @route   GET /api/tournaments
// @access  Public
exports.getAllTournaments = asyncHandler(async (req, res) => {
  const { status, season, page = 1, limit = 10 } = req.query;

  const query = {};

  if (status) {
    query.status = status;
  }

  if (season) {
    query.season = season;
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const tournaments = await Tournament.find(query)
    .populate('createdBy', 'name')
    .populate('teams', 'name shortName logo')
    .select('-activityLog')
    .skip(skip)
    .limit(parseInt(limit))
    .sort({ startDate: -1 });

  const total = await Tournament.countDocuments(query);

  res.json({
    success: true,
    data: tournaments,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / parseInt(limit))
    }
  });
});

// @desc    Get single tournament
// @route   GET /api/tournaments/:id
// @access  Public
exports.getTournament = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id)
    .populate('createdBy', 'name email')
    .populate('organizers', 'name email')
    .populate('teams', 'name shortName logo primaryColor stats')
    .populate('awards.orangeCap.player', 'name photo team')
    .populate('awards.purpleCap.player', 'name photo team')
    .populate('awards.mvp.player', 'name photo team');

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  res.json({
    success: true,
    data: tournament
  });
});

// @desc    Create tournament
// @route   POST /api/tournaments
// @access  Private/Admin
exports.createTournament = asyncHandler(async (req, res) => {
  req.body.createdBy = req.user.id;

  // Set default bid increments if not provided
  if (!req.body.auctionConfig?.bidIncrements) {
    req.body.auctionConfig = {
      ...req.body.auctionConfig,
      bidIncrements: [
        { upTo: 1000000, increment: 100000 },
        { upTo: 5000000, increment: 200000 },
        { upTo: 10000000, increment: 500000 },
        { upTo: 100000000, increment: 1000000 }
      ]
    };
  }

  const tournament = await Tournament.create(req.body);

  res.status(201).json({
    success: true,
    data: tournament
  });
});

// @desc    Update tournament
// @route   PUT /api/tournaments/:id
// @access  Private/Admin
exports.updateTournament = asyncHandler(async (req, res) => {
  let tournament = await Tournament.findById(req.params.id);

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  // Prevent updating certain fields if tournament has started
  if (tournament.status !== 'setup') {
    const restrictedFields = ['config.numberOfTeams', 'config.budgetPerTeam'];
    for (const field of restrictedFields) {
      if (req.body[field]) {
        return res.status(400).json({
          success: false,
          error: `Cannot update ${field} after tournament has started`
        });
      }
    }
  }

  tournament = await Tournament.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  res.json({
    success: true,
    data: tournament
  });
});

// @desc    Delete tournament
// @route   DELETE /api/tournaments/:id
// @access  Private/Admin
exports.deleteTournament = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id);

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  // Only allow deletion if tournament is in setup or cancelled
  if (!['setup', 'cancelled'].includes(tournament.status)) {
    return res.status(400).json({
      success: false,
      error: 'Cannot delete tournament that has already started'
    });
  }

  // Delete related data
  await Team.deleteMany({ tournament: tournament._id });
  await Player.deleteMany({ tournament: tournament._id });
  await Match.deleteMany({ tournament: tournament._id });

  // Delete banner from Cloudinary
  if (tournament.banner) {
    const publicId = getPublicIdFromUrl(tournament.banner);
    await deleteImage(publicId);
  }

  await tournament.deleteOne();

  res.json({
    success: true,
    message: 'Tournament and related data deleted successfully'
  });
});

// @desc    Update tournament status
// @route   PUT /api/tournaments/:id/status
// @access  Private/Admin
exports.updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const tournament = await Tournament.findById(req.params.id);

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  const validTransitions = {
    'setup': ['auction_live', 'cancelled'],
    'auction_live': ['matches_live', 'setup', 'cancelled'],
    'matches_live': ['completed', 'cancelled'],
    'completed': [],
    'cancelled': ['setup']
  };

  if (!validTransitions[tournament.status].includes(status)) {
    return res.status(400).json({
      success: false,
      error: `Cannot transition from ${tournament.status} to ${status}`
    });
  }

  // Validate transition requirements
  if (status === 'auction_live') {
    const teamCount = await Team.countDocuments({ tournament: tournament._id });
    if (teamCount < 2) {
      return res.status(400).json({
        success: false,
        error: 'At least 2 teams required to start auction'
      });
    }

    const playerCount = await Player.countDocuments({ tournament: tournament._id });
    if (playerCount < tournament.config.minPlayersPerTeam * teamCount) {
      return res.status(400).json({
        success: false,
        error: 'Not enough players registered for auction'
      });
    }
  }

  if (status === 'matches_live') {
    // Temporarily disabled minimum players check for testing
    // const teams = await Team.find({ tournament: tournament._id });
    // for (const team of teams) {
    //   if (team.squad.length < tournament.config.minPlayersPerTeam) {
    //     return res.status(400).json({
    //       success: false,
    //       error: `Team ${team.name} doesn't have minimum required players`
    //     });
    //   }
    // }
  }

  tournament.status = status;
  await tournament.save();

  // Emit socket event
  const io = req.app.get('io');
  io.to(`tournament:${tournament._id}`).emit('tournament:status_changed', {
    tournamentId: tournament._id,
    status: tournament.status
  });

  res.json({
    success: true,
    data: tournament
  });
});

// @desc    Lock tournament stage
// @route   PUT /api/tournaments/:id/lock/:stage
// @access  Private/Admin
exports.lockStage = asyncHandler(async (req, res) => {
  const { stage } = req.params;
  const { locked } = req.body;

  const validStages = ['teams', 'players', 'auction', 'matches'];
  if (!validStages.includes(stage)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid stage'
    });
  }

  const tournament = await Tournament.findById(req.params.id);

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  tournament.locks[`${stage}Locked`] = locked !== false;
  await tournament.save();

  res.json({
    success: true,
    data: tournament
  });
});

// @desc    Upload tournament banner
// @route   POST /api/tournaments/:id/banner
// @access  Private/Admin
exports.uploadBanner = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id);

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: 'Please upload a file'
    });
  }

  // Delete old banner if exists
  if (tournament.banner) {
    const publicId = getPublicIdFromUrl(tournament.banner);
    await deleteImage(publicId);
  }

  tournament.banner = req.file.path;
  await tournament.save();

  res.json({
    success: true,
    data: { banner: tournament.banner }
  });
});

// @desc    Get tournament standings
// @route   GET /api/tournaments/:id/standings
// @access  Public
exports.getStandings = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id);

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  const teams = await Team.find({ tournament: tournament._id })
    .select('name shortName logo primaryColor stats')
    .sort({ 'stats.points': -1, 'stats.netRunRate': -1 });

  res.json({
    success: true,
    data: teams
  });
});

// @desc    Get tournament statistics
// @route   GET /api/tournaments/:id/stats
// @access  Public
exports.getTournamentStats = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id);

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  // Top run scorers
  const topRunScorers = await Player.find({ tournament: tournament._id })
    .select('name photo team stats.runs stats.innings stats.notOuts stats.strikeRate stats.highestScore')
    .populate('team', 'name shortName')
    .sort({ 'stats.runs': -1 })
    .limit(10);

  // Top wicket takers
  const topWicketTakers = await Player.find({ tournament: tournament._id })
    .select('name photo team stats.wickets stats.oversBowled stats.runsConceded stats.economyRate stats.bestBowlingWickets stats.bestBowlingRuns')
    .populate('team', 'name shortName')
    .sort({ 'stats.wickets': -1 })
    .limit(10);

  // Best strike rates (min 30 balls)
  const bestStrikeRates = await Player.find({ 
    tournament: tournament._id,
    'stats.ballsFaced': { $gte: 30 }
  })
    .select('name photo team stats.runs stats.ballsFaced stats.strikeRate')
    .populate('team', 'name shortName')
    .sort({ 'stats.strikeRate': -1 })
    .limit(10);

  // Best economy (min 6 overs)
  const bestEconomy = await Player.find({ 
    tournament: tournament._id,
    'stats.oversBowled': { $gte: 6 }
  })
    .select('name photo team stats.wickets stats.oversBowled stats.runsConceded stats.economyRate')
    .populate('team', 'name shortName')
    .sort({ 'stats.economyRate': 1 })
    .limit(10);

  res.json({
    success: true,
    data: {
      topRunScorers,
      topWicketTakers,
      bestStrikeRates,
      bestEconomy,
      tournamentStats: tournament.statsCache
    }
  });
});

// @desc    Get tournament awards
// @route   GET /api/tournaments/:id/awards
// @access  Public
exports.getAwards = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id)
    .populate({
      path: 'awards.orangeCap.player',
      select: 'name photo stats.runs stats.innings',
      populate: { path: 'team', select: 'name shortName logo' }
    })
    .populate({
      path: 'awards.purpleCap.player',
      select: 'name photo stats.wickets stats.oversBowled',
      populate: { path: 'team', select: 'name shortName logo' }
    })
    .populate({
      path: 'awards.mvp.player',
      select: 'name photo stats',
      populate: { path: 'team', select: 'name shortName logo' }
    })
    .populate({
      path: 'awards.bestEconomy.player',
      select: 'name photo stats.economyRate stats.oversBowled',
      populate: { path: 'team', select: 'name shortName logo' }
    });

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  res.json({
    success: true,
    data: tournament.awards
  });
});

// @desc    Update tournament awards (admin override)
// @route   PUT /api/tournaments/:id/awards
// @access  Private/Admin
exports.updateAwards = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id);

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  const { orangeCap, purpleCap, mvp, bestEconomy } = req.body;

  if (orangeCap) tournament.awards.orangeCap = orangeCap;
  if (purpleCap) tournament.awards.purpleCap = purpleCap;
  if (mvp) tournament.awards.mvp = mvp;
  if (bestEconomy) tournament.awards.bestEconomy = bestEconomy;

  await tournament.save();

  res.json({
    success: true,
    data: tournament.awards
  });
});
