const Player = require('../models/Player');
const Team = require('../models/Team');
const Match = require('../models/Match');
const Tournament = require('../models/Tournament');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Get tournament overview stats
// @route   GET /api/stats/tournament/:tournamentId/overview
// @access  Public
exports.getTournamentOverview = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.tournamentId);

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  const matchStats = await Match.aggregate([
    { $match: { tournament: tournament._id } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);

  const totalPlayers = await Player.countDocuments({ tournament: tournament._id });
  const totalTeams = await Team.countDocuments({ tournament: tournament._id });

  // Top performers
  const topScorer = await Player.findOne({ tournament: tournament._id })
    .sort({ 'stats.runs': -1 })
    .select('name photo stats.runs team')
    .populate('team', 'name shortName');

  const topWicketTaker = await Player.findOne({ tournament: tournament._id })
    .sort({ 'stats.wickets': -1 })
    .select('name photo stats.wickets team')
    .populate('team', 'name shortName');

  // Highest score in a match
  const highestInningsScore = await Match.aggregate([
    { $match: { tournament: tournament._id, status: 'completed' } },
    { $unwind: '$innings1.batting' },
    { $sort: { 'innings1.batting.runs': -1 } },
    { $limit: 1 },
    {
      $lookup: {
        from: 'players',
        localField: 'innings1.batting.player',
        foreignField: '_id',
        as: 'player'
      }
    },
    { $unwind: '$player' }
  ]);

  res.json({
    success: true,
    data: {
      tournament: {
        name: tournament.name,
        status: tournament.status,
        startDate: tournament.startDate,
        endDate: tournament.endDate
      },
      matchStats: matchStats.reduce((acc, curr) => {
        acc[curr._id] = curr.count;
        return acc;
      }, {}),
      totalPlayers,
      totalTeams,
      topPerformers: {
        topScorer,
        topWicketTaker
      },
      records: {
        highestInningsScore: highestInningsScore[0] || null
      },
      awards: tournament.awards
    }
  });
});

// @desc    Get batting statistics
// @route   GET /api/stats/tournament/:tournamentId/batting
// @access  Public
exports.getBattingStats = asyncHandler(async (req, res) => {
  const { 
    sortBy = 'runs', 
    order = 'desc',
    minInnings = 1,
    page = 1,
    limit = 20
  } = req.query;

  const query = {
    tournament: req.params.tournamentId,
    'stats.innings': { $gte: parseInt(minInnings) }
  };

  const sortOptions = {};
  sortOptions[`stats.${sortBy}`] = order === 'desc' ? -1 : 1;

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const players = await Player.find(query)
    .select('name photo team stats.matches stats.innings stats.runs stats.ballsFaced stats.notOuts stats.highestScore stats.isHighestNotOut stats.fours stats.sixes stats.fifties stats.hundreds stats.ducks stats.battingAverage stats.strikeRate')
    .populate('team', 'name shortName logo')
    .sort(sortOptions)
    .skip(skip)
    .limit(parseInt(limit));

  const total = await Player.countDocuments(query);

  res.json({
    success: true,
    data: players,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / parseInt(limit))
    }
  });
});

// @desc    Get bowling statistics
// @route   GET /api/stats/tournament/:tournamentId/bowling
// @access  Public
exports.getBowlingStats = asyncHandler(async (req, res) => {
  const { 
    sortBy = 'wickets', 
    order = 'desc',
    minOvers = 1,
    page = 1,
    limit = 20
  } = req.query;

  const query = {
    tournament: req.params.tournamentId,
    'stats.oversBowled': { $gte: parseInt(minOvers) }
  };

  const sortOptions = {};
  if (sortBy === 'economy') {
    sortOptions['stats.economyRate'] = order === 'desc' ? -1 : 1;
  } else {
    sortOptions[`stats.${sortBy}`] = order === 'desc' ? -1 : 1;
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const players = await Player.find(query)
    .select('name photo team stats.matches stats.oversBowled stats.ballsBowled stats.runsConceded stats.wickets stats.maidens stats.bestBowlingWickets stats.bestBowlingRuns stats.fourWickets stats.fiveWickets stats.bowlingAverage stats.economyRate stats.bowlingStrikeRate stats.wides stats.noBalls')
    .populate('team', 'name shortName logo')
    .sort(sortOptions)
    .skip(skip)
    .limit(parseInt(limit));

  const total = await Player.countDocuments(query);

  res.json({
    success: true,
    data: players,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / parseInt(limit))
    }
  });
});

// @desc    Get fielding statistics
// @route   GET /api/stats/tournament/:tournamentId/fielding
// @access  Public
exports.getFieldingStats = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const players = await Player.find({ tournament: req.params.tournamentId })
    .select('name photo team stats.catches stats.stumpings stats.runOuts')
    .populate('team', 'name shortName logo')
    .sort({ 'stats.catches': -1, 'stats.stumpings': -1 })
    .skip(skip)
    .limit(parseInt(limit));

  // Filter to only show players with fielding dismissals
  const filteredPlayers = players.filter(p => 
    p.stats.catches > 0 || p.stats.stumpings > 0 || p.stats.runOuts > 0
  );

  res.json({
    success: true,
    data: filteredPlayers
  });
});

// @desc    Get team statistics
// @route   GET /api/stats/tournament/:tournamentId/team/:teamId
// @access  Public
exports.getTeamStats = asyncHandler(async (req, res) => {
  const team = await Team.findById(req.params.teamId)
    .populate('captain', 'name photo')
    .populate('viceCaptain', 'name photo');

  if (!team) {
    return res.status(404).json({
      success: false,
      error: 'Team not found'
    });
  }

  // Get team's players with stats
  const players = await Player.find({ team: team._id })
    .select('name photo role stats')
    .sort({ 'stats.runs': -1 });

  // Get team's match results
  const matches = await Match.find({
    tournament: req.params.tournamentId,
    $or: [{ team1: team._id }, { team2: team._id }],
    status: 'completed'
  })
    .populate('team1', 'name shortName')
    .populate('team2', 'name shortName')
    .populate('result.winner', 'name shortName')
    .select('matchNumber team1 team2 result scheduledDate')
    .sort({ scheduledDate: -1 });

  // Calculate team batting stats
  const teamBattingStats = {
    totalRuns: players.reduce((sum, p) => sum + p.stats.runs, 0),
    totalFours: players.reduce((sum, p) => sum + p.stats.fours, 0),
    totalSixes: players.reduce((sum, p) => sum + p.stats.sixes, 0),
    topScorer: players.sort((a, b) => b.stats.runs - a.stats.runs)[0]
  };

  // Calculate team bowling stats
  const teamBowlingStats = {
    totalWickets: players.reduce((sum, p) => sum + p.stats.wickets, 0),
    topWicketTaker: players.sort((a, b) => b.stats.wickets - a.stats.wickets)[0]
  };

  res.json({
    success: true,
    data: {
      team: {
        id: team._id,
        name: team.name,
        shortName: team.shortName,
        logo: team.logo,
        captain: team.captain,
        viceCaptain: team.viceCaptain,
        stats: team.stats
      },
      players,
      battingStats: teamBattingStats,
      bowlingStats: teamBowlingStats,
      recentMatches: matches.slice(0, 5),
      allMatches: matches
    }
  });
});

// @desc    Get player career stats
// @route   GET /api/stats/player/:id/career
// @access  Public
exports.getPlayerCareerStats = asyncHandler(async (req, res) => {
  const player = await Player.findById(req.params.id)
    .populate('team', 'name shortName logo')
    .populate('tournament', 'name season');

  if (!player) {
    return res.status(404).json({
      success: false,
      error: 'Player not found'
    });
  }

  res.json({
    success: true,
    data: {
      player: {
        id: player._id,
        name: player.name,
        photo: player.photo,
        role: player.role,
        battingStyle: player.battingStyle,
        bowlingStyle: player.bowlingStyle,
        team: player.team,
        tournament: player.tournament
      },
      stats: player.stats
    }
  });
});

// @desc    Get player match history
// @route   GET /api/stats/player/:id/match-history
// @access  Public
exports.getPlayerMatchHistory = asyncHandler(async (req, res) => {
  const player = await Player.findById(req.params.id);

  if (!player) {
    return res.status(404).json({
      success: false,
      error: 'Player not found'
    });
  }

  // Find matches where player was in playing XI
  const matches = await Match.find({
    $or: [
      { 'playingXI.team1': player._id },
      { 'playingXI.team2': player._id }
    ],
    status: 'completed'
  })
    .populate('team1', 'name shortName')
    .populate('team2', 'name shortName')
    .select('matchNumber team1 team2 innings1 innings2 result scheduledDate')
    .sort({ scheduledDate: -1 });

  // Extract player's performance from each match
  const performances = matches.map(match => {
    const batting1 = match.innings1?.batting?.find(
      b => b.player.toString() === player._id.toString()
    );
    const batting2 = match.innings2?.batting?.find(
      b => b.player.toString() === player._id.toString()
    );
    const bowling1 = match.innings1?.bowling?.find(
      b => b.player.toString() === player._id.toString()
    );
    const bowling2 = match.innings2?.bowling?.find(
      b => b.player.toString() === player._id.toString()
    );

    return {
      matchId: match._id,
      matchNumber: match.matchNumber,
      teams: `${match.team1.shortName} vs ${match.team2.shortName}`,
      date: match.scheduledDate,
      batting: batting1 || batting2 || null,
      bowling: bowling1 || bowling2 || null
    };
  });

  res.json({
    success: true,
    data: performances
  });
});

// @desc    Get leaderboard
// @route   GET /api/stats/tournament/:tournamentId/leaderboard/:type
// @access  Public
exports.getLeaderboard = asyncHandler(async (req, res) => {
  const { type } = req.params;
  const { limit = 10 } = req.query;

  let query = { tournament: req.params.tournamentId };
  let sort = {};
  let select = 'name photo team';

  switch (type) {
    case 'runs':
      sort = { 'stats.runs': -1 };
      select += ' stats.runs stats.innings stats.battingAverage stats.strikeRate';
      break;
    case 'wickets':
      sort = { 'stats.wickets': -1 };
      select += ' stats.wickets stats.oversBowled stats.economyRate stats.bowlingAverage';
      break;
    case 'strike-rate':
      query['stats.ballsFaced'] = { $gte: 30 };
      sort = { 'stats.strikeRate': -1 };
      select += ' stats.strikeRate stats.runs stats.ballsFaced';
      break;
    case 'economy':
      query['stats.oversBowled'] = { $gte: 6 };
      sort = { 'stats.economyRate': 1 };
      select += ' stats.economyRate stats.wickets stats.oversBowled stats.runsConceded';
      break;
    case 'catches':
      sort = { 'stats.catches': -1 };
      select += ' stats.catches';
      break;
    case 'sixes':
      sort = { 'stats.sixes': -1 };
      select += ' stats.sixes stats.runs';
      break;
    case 'fours':
      sort = { 'stats.fours': -1 };
      select += ' stats.fours stats.runs';
      break;
    case 'fifties':
      sort = { 'stats.fifties': -1 };
      select += ' stats.fifties stats.hundreds stats.runs';
      break;
    case 'mom':
      sort = { 'stats.manOfTheMatch': -1 };
      select += ' stats.manOfTheMatch';
      break;
    default:
      return res.status(400).json({
        success: false,
        error: 'Invalid leaderboard type'
      });
  }

  const players = await Player.find(query)
    .select(select)
    .populate('team', 'name shortName logo')
    .sort(sort)
    .limit(parseInt(limit));

  res.json({
    success: true,
    data: players
  });
});
