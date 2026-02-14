const Team = require('../models/Team');
const Tournament = require('../models/Tournament');
const Player = require('../models/Player');
const { asyncHandler } = require('../middleware/errorHandler');
const { deleteImage, getPublicIdFromUrl } = require('../config/cloudinary');

// @desc    Get teams by tournament
// @route   GET /api/teams/tournament/:tournamentId
// @access  Public
exports.getTeamsByTournament = asyncHandler(async (req, res) => {
  const teams = await Team.find({ tournament: req.params.tournamentId })
    .populate('owner', 'name email')
    .populate('captain', 'name photo')
    .populate('viceCaptain', 'name photo')
    .sort({ 'stats.points': -1, 'stats.netRunRate': -1 });

  res.json({
    success: true,
    data: teams
  });
});

// @desc    Get single team
// @route   GET /api/teams/:id
// @access  Public
exports.getTeam = asyncHandler(async (req, res) => {
  const team = await Team.findById(req.params.id)
    .populate('tournament', 'name season status config')
    .populate('owner', 'name email')
    .populate('captain', 'name photo role')
    .populate('viceCaptain', 'name photo role');

  if (!team) { 
    return res.status(404).json({
      success: false,
      error: 'Team not found'
    });
  }

  res.json({
    success: true,
    data: team
  });
});

// @desc    Get team squad
// @route   GET /api/teams/:id/squad
// @access  Public
exports.getTeamSquad = asyncHandler(async (req, res) => {
  const team = await Team.findById(req.params.id);

  if (!team) {
    return res.status(404).json({
      success: false,
      error: 'Team not found'
    });
  }

  const players = await Player.find({ team: team._id })
    .select('name photo role location soldPrice stats')
    .sort({ role: 1, 'stats.runs': -1 });

  // Group by role
  const grouped = {
    batsmen: players.filter(p => p.role === 'BAT'),
    bowlers: players.filter(p => p.role === 'BOWL'),
    allRounders: players.filter(p => p.role === 'AR'),
    wicketKeepers: players.filter(p => p.role === 'WK')
  };

  res.json({
    success: true,
    data: {
      team: {
        id: team._id,
        name: team.name,
        shortName: team.shortName,
        logo: team.logo,
        budget: team.budget
      },
      squad: players,
      grouped,
      count: players.length
    }
  });
});

// @desc    Create team
// @route   POST /api/teams
// @access  Private/Admin
exports.createTeam = asyncHandler(async (req, res) => {
  const { tournament: tournamentId } = req.body;

  // Check tournament exists
  const tournament = await Tournament.findById(tournamentId);
  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  // Check if tournament teams are locked
  if (tournament.locks.teamsLocked) {
    return res.status(400).json({
      success: false,
      error: 'Teams are locked for this tournament'
    });
  }

  // Check team limit
  const currentTeamCount = await Team.countDocuments({ tournament: tournamentId });
  if (currentTeamCount >= tournament.config.numberOfTeams) {
    return res.status(400).json({
      success: false,
      error: 'Maximum number of teams reached for this tournament'
    });
  }

  // Set budget from tournament config
  req.body.budget = {
    total: tournament.config.budgetPerTeam,
    spent: 0,
    remaining: tournament.config.budgetPerTeam
  };

  const team = await Team.create(req.body);

  // Add team to tournament
  tournament.teams.push(team._id);
  await tournament.save();

  res.status(201).json({
    success: true,
    data: team
  });
});

// @desc    Update team
// @route   PUT /api/teams/:id
// @access  Private/Admin
exports.updateTeam = asyncHandler(async (req, res) => {
  let team = await Team.findById(req.params.id);

  if (!team) {
    return res.status(404).json({
      success: false,
      error: 'Team not found'
    });
  }

  if (team.isLocked) {
    return res.status(400).json({
      success: false,
      error: 'Team is locked and cannot be updated'
    });
  }

  // Prevent budget manipulation
  delete req.body.budget;
  delete req.body.squad;
  delete req.body.stats;

  team = await Team.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });

  res.json({
    success: true,
    data: team
  });
});

// @desc    Delete team
// @route   DELETE /api/teams/:id
// @access  Private/Admin
exports.deleteTeam = asyncHandler(async (req, res) => {
  const team = await Team.findById(req.params.id);

  if (!team) {
    return res.status(404).json({
      success: false,
      error: 'Team not found'
    });
  }

  if (team.isLocked) {
    return res.status(400).json({
      success: false,
      error: 'Team is locked and cannot be deleted'
    });
  }

  // Check tournament status
  const tournament = await Tournament.findById(team.tournament);
  if (tournament && !['setup', 'cancelled'].includes(tournament.status)) {
    return res.status(400).json({
      success: false,
      error: 'Cannot delete team after tournament has started'
    });
  }

  // Reset players from this team
  await Player.updateMany(
    { team: team._id },
    { 
      $set: { 
        team: null, 
        status: 'available',
        soldPrice: null 
      }
    }
  );

  // Remove from tournament
  if (tournament) {
    tournament.teams = tournament.teams.filter(
      t => t.toString() !== team._id.toString()
    );
    await tournament.save();
  }

  // Delete logo from Cloudinary
  if (team.logo) {
    const publicId = getPublicIdFromUrl(team.logo);
    await deleteImage(publicId);
  }

  await team.deleteOne();

  res.json({
    success: true,
    message: 'Team deleted successfully'
  });
});

// @desc    Lock team
// @route   PUT /api/teams/:id/lock
// @access  Private/Admin
exports.lockTeam = asyncHandler(async (req, res) => {
  const { locked } = req.body;
  const team = await Team.findById(req.params.id);

  if (!team) {
    return res.status(404).json({
      success: false,
      error: 'Team not found'
    });
  }

  team.isLocked = locked !== false;
  await team.save();

  res.json({
    success: true,
    data: team
  });
});

// @desc    Upload team logo
// @route   POST /api/teams/:id/logo
// @access  Private/Admin or Team Owner
exports.uploadLogo = asyncHandler(async (req, res) => {
  const team = await Team.findById(req.params.id);

  if (!team) {
    return res.status(404).json({
      success: false,
      error: 'Team not found'
    });
  }

  // Check if user is team owner (if not admin)
  if (req.user.role === 'team_owner' && 
      (!team.owner || team.owner.toString() !== req.user.id)) {
    return res.status(403).json({
      success: false,
      error: 'Not authorized to update this team'
    });
  }

  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: 'Please upload a file'
    });
  }

  // Delete old logo if exists
  if (team.logo) {
    const publicId = getPublicIdFromUrl(team.logo);
    await deleteImage(publicId);
  }

  team.logo = req.file.path;
  await team.save();

  res.json({
    success: true,
    data: { logo: team.logo }
  });
});

// @desc    Set team captain and vice captain
// @route   PUT /api/teams/:id/captain
// @access  Private/Admin or Team Owner
exports.setCaptain = asyncHandler(async (req, res) => {
  const { captainId, viceCaptainId } = req.body;
  const team = await Team.findById(req.params.id);

  if (!team) {
    return res.status(404).json({
      success: false,
      error: 'Team not found'
    });
  }

  // Check if user is team owner (if not admin)
  if (req.user.role === 'team_owner' && 
      (!team.owner || team.owner.toString() !== req.user.id)) {
    return res.status(403).json({
      success: false,
      error: 'Not authorized to update this team'
    });
  }

  // Validate players belong to team
  if (captainId) {
    const captain = await Player.findOne({ _id: captainId, team: team._id });
    if (!captain) {
      return res.status(400).json({
        success: false,
        error: 'Captain must be a player in the team'
      });
    }
    team.captain = captainId;
  }

  if (viceCaptainId) {
    const viceCaptain = await Player.findOne({ _id: viceCaptainId, team: team._id });
    if (!viceCaptain) {
      return res.status(400).json({
        success: false,
        error: 'Vice captain must be a player in the team'
      });
    }
    team.viceCaptain = viceCaptainId;
  }

  await team.save();

  const updatedTeam = await Team.findById(team._id)
    .populate('captain', 'name photo role')
    .populate('viceCaptain', 'name photo role');

  res.json({
    success: true,
    data: updatedTeam
  });
});
