const Match = require('../models/Match');
const Tournament = require('../models/Tournament');
const Team = require('../models/Team');
const Player = require('../models/Player');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Get matches by tournament
// @route   GET /api/matches/tournament/:tournamentId
// @access  Public
exports.getMatchesByTournament = asyncHandler(async (req, res) => {
  const { status, team, page = 1, limit = 20 } = req.query;

  const query = { tournament: req.params.tournamentId };

  if (status) query.status = status;
  if (team) {
    query.$or = [{ team1: team }, { team2: team }];
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const matches = await Match.find(query)
    .populate('team1', 'name shortName logo primaryColor')
    .populate('team2', 'name shortName logo primaryColor')
    .populate('result.winner', 'name shortName')
    .populate('manOfTheMatch.player', 'name photo')
    .select('-innings1.balls -innings2.balls')
    .skip(skip)
    .limit(parseInt(limit))
    .sort({ scheduledDate: 1, matchNumber: 1 });

  const total = await Match.countDocuments(query);

  res.json({
    success: true,
    data: matches,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / parseInt(limit))
    }
  });
});

// @desc    Get single match
// @route   GET /api/matches/:id
// @access  Public
exports.getMatch = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.id)
    .populate('tournament', 'name season config')
    .populate('team1', 'name shortName logo primaryColor')
    .populate('team2', 'name shortName logo primaryColor')
    .populate('toss.winner', 'name shortName')
    .populate('result.winner', 'name shortName')
    .populate('playingXI.team1', 'name photo role')
    .populate('playingXI.team2', 'name photo role')
    .populate('manOfTheMatch.player', 'name photo team')
    .populate('innings1.battingTeam', 'name shortName')
    .populate('innings1.bowlingTeam', 'name shortName')
    .populate('innings2.battingTeam', 'name shortName')
    .populate('innings2.bowlingTeam', 'name shortName')
    .populate('scorers', 'name');

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  res.json({
    success: true,
    data: match
  });
});

// @desc    Get match scorecard
// @route   GET /api/matches/:id/scorecard
// @access  Public
exports.getScorecard = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.id)
    .populate('team1', 'name shortName logo')
    .populate('team2', 'name shortName logo')
    .populate('toss.winner', 'name shortName')
    .populate('result.winner', 'name shortName')
    .populate('innings1.battingTeam', 'name shortName')
    .populate('innings1.bowlingTeam', 'name shortName')
    .populate('innings1.batting.player', 'name photo')
    .populate('innings1.batting.dismissal.bowler', 'name')
    .populate('innings1.batting.dismissal.fielder', 'name')
    .populate('innings1.bowling.player', 'name photo')
    .populate('innings1.fallOfWickets.player', 'name')
    .populate('innings2.battingTeam', 'name shortName')
    .populate('innings2.bowlingTeam', 'name shortName')
    .populate('innings2.batting.player', 'name photo')
    .populate('innings2.batting.dismissal.bowler', 'name')
    .populate('innings2.batting.dismissal.fielder', 'name')
    .populate('innings2.bowling.player', 'name photo')
    .populate('innings2.fallOfWickets.player', 'name')
    .populate('manOfTheMatch.player', 'name photo team');

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  res.json({
    success: true,
    data: {
      match: {
        id: match._id,
        matchNumber: match.matchNumber,
        team1: match.team1,
        team2: match.team2,
        venue: match.venue,
        status: match.status,
        toss: match.toss,
        result: match.result,
        manOfTheMatch: match.manOfTheMatch
      },
      innings1: match.innings1,
      innings2: match.innings2
    }
  });
});

// @desc    Get live score
// @route   GET /api/matches/:id/live
// @access  Public
exports.getLiveScore = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.id)
    .populate('team1', 'name shortName logo')
    .populate('team2', 'name shortName logo')
    .select('status currentInnings innings1 innings2 target overs');

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  const currentInnings = match.currentInnings === 1 ? match.innings1 : match.innings2;

  let liveData = {
    matchId: match._id,
    status: match.status,
    currentInnings: match.currentInnings,
    team1: match.team1,
    team2: match.team2,
    innings1Score: match.innings1 ? {
      runs: match.innings1.totalRuns,
      wickets: match.innings1.totalWickets,
      overs: `${match.innings1.totalOvers}.${match.innings1.totalBalls % 6}`
    } : null
  };

  if (match.currentInnings === 2 && match.innings2) {
    liveData.innings2Score = {
      runs: match.innings2.totalRuns,
      wickets: match.innings2.totalWickets,
      overs: `${match.innings2.totalOvers}.${match.innings2.totalBalls % 6}`
    };
    liveData.target = match.target;
    liveData.requiredRunRate = match.calculateRequiredRunRate();
  }

  if (currentInnings) {
    liveData.currentScore = {
      runs: currentInnings.totalRuns,
      wickets: currentInnings.totalWickets,
      overs: `${currentInnings.totalOvers}.${currentInnings.totalBalls % 6}`,
      runRate: currentInnings.runRate
    };

    // Last few balls
    if (currentInnings.balls && currentInnings.balls.length > 0) {
      liveData.recentBalls = currentInnings.balls.slice(-6);
    }
  }

  res.json({
    success: true,
    data: liveData
  });
});

// @desc    Create match
// @route   POST /api/matches
// @access  Private/Admin
exports.createMatch = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.body.tournament);

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  // Validate teams
  const team1 = await Team.findById(req.body.team1);
  const team2 = await Team.findById(req.body.team2);

  if (!team1 || !team2) {
    return res.status(404).json({
      success: false,
      error: 'One or both teams not found'
    });
  }

  if (team1._id.equals(team2._id)) {
    return res.status(400).json({
      success: false,
      error: 'Team 1 and Team 2 cannot be the same'
    });
  }

  // Auto-assign match number
  const matchCount = await Match.countDocuments({ tournament: tournament._id });
  req.body.matchNumber = matchCount + 1;

  // Set overs from tournament config if not provided
  if (!req.body.overs) {
    req.body.overs = tournament.config.oversPerInnings;
  }

  if (!req.body.maxOversPerBowler) {
    req.body.maxOversPerBowler = tournament.config.maxOversPerBowler;
  }

  req.body.createdBy = req.user.id;

  const match = await Match.create(req.body);

  const populatedMatch = await Match.findById(match._id)
    .populate('team1', 'name shortName logo')
    .populate('team2', 'name shortName logo');

  res.status(201).json({
    success: true,
    data: populatedMatch
  });
});

// @desc    Update match
// @route   PUT /api/matches/:id
// @access  Private/Admin
exports.updateMatch = asyncHandler(async (req, res) => {
  let match = await Match.findById(req.params.id);

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  // Prevent updating certain fields after match has started
  if (['live', 'completed'].includes(match.status)) {
    delete req.body.team1;
    delete req.body.team2;
    delete req.body.overs;
  }

  match = await Match.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  }).populate('team1', 'name shortName logo')
    .populate('team2', 'name shortName logo');

  res.json({
    success: true,
    data: match
  });
});

// @desc    Delete match
// @route   DELETE /api/matches/:id
// @access  Private/Admin
exports.deleteMatch = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.id);

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  if (['live', 'completed'].includes(match.status)) {
    return res.status(400).json({
      success: false,
      error: 'Cannot delete a match that has started or completed'
    });
  }

  await match.deleteOne();

  res.json({
    success: true,
    message: 'Match deleted successfully'
  });
});

// @desc    Conduct toss
// @route   POST /api/matches/:id/toss
// @access  Private/Admin or Scorer
exports.conductToss = asyncHandler(async (req, res) => {
  const { winnerId, decision } = req.body;
  const match = await Match.findById(req.params.id);

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  if (match.status !== 'scheduled') {
    return res.status(400).json({
      success: false,
      error: 'Toss can only be conducted for scheduled matches'
    });
  }

  // Validate winner is one of the teams - compare as strings for consistency
  const team1Id = match.team1._id.toString();
  const team2Id = match.team2._id.toString();
  const winnerIdStr = winnerId.toString();

  if (winnerIdStr !== team1Id && winnerIdStr !== team2Id) {
    return res.status(400).json({
      success: false,
      error: 'Toss winner must be one of the playing teams'
    });
  }

  if (!['bat', 'bowl'].includes(decision)) {
    return res.status(400).json({
      success: false,
      error: 'Decision must be either bat or bowl'
    });
  }

  match.toss = {
    winner: winnerId,
    decision: decision,
    conductedAt: new Date()
  };
  match.status = 'toss';

  await match.save();

  const populatedMatch = await Match.findById(match._id)
    .populate('toss.winner', 'name shortName');

  // Emit socket event
  const io = req.app.get('io');
  io.to(`match:${match._id}`).emit('match:toss', {
    toss: populatedMatch.toss
  });

  res.json({
    success: true,
    data: populatedMatch
  });
});

// @desc    Set playing XI
// @route   PUT /api/matches/:id/playing-xi
// @access  Private/Admin or Scorer
exports.setPlayingXI = asyncHandler(async (req, res) => {
  const { team1XI, team2XI } = req.body;
  const match = await Match.findById(req.params.id);

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  // Validate players belong to respective teams
  if (team1XI) {
    const team1Players = await Player.find({
      _id: { $in: team1XI },
      team: match.team1
    });
    if (team1Players.length !== team1XI.length) {
      return res.status(400).json({
        success: false,
        error: 'All Team 1 players must belong to the team'
      });
    }
    match.playingXI.team1 = team1XI;
  }

  if (team2XI) {
    const team2Players = await Player.find({
      _id: { $in: team2XI },
      team: match.team2
    });
    if (team2Players.length !== team2XI.length) {
      return res.status(400).json({
        success: false,
        error: 'All Team 2 players must belong to the team'
      });
    }
    match.playingXI.team2 = team2XI;
  }

  await match.save();

  res.json({
    success: true,
    data: match.playingXI
  });
});

// @desc    Start match
// @route   POST /api/matches/:id/start
// @access  Private/Admin or Scorer
exports.startMatch = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.id)
    .populate('team1', 'name shortName')
    .populate('team2', 'name shortName');

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  if (!match.toss.winner) {
    return res.status(400).json({
      success: false,
      error: 'Toss must be conducted before starting match'
    });
  }

  // Temporarily disabled minimum player check for testing
  // if (match.playingXI.team1.length < 2 || match.playingXI.team2.length < 2) {
  //   return res.status(400).json({
  //     success: false,
  //     error: 'Both teams must have at least 2 players in playing XI'
  //   });
  // }

  // Determine batting and bowling teams
  // Handle both populated winner (object) and raw ObjectId/string
  const team1Id = match.team1._id.toString();
  const team2Id = match.team2._id.toString();

  const winnerIdStr = (() => {
    if (!match.toss || !match.toss.winner) return null;
    // If populated, winner may be an object with _id
    if (typeof match.toss.winner === 'object') return match.toss.winner._id?.toString();
    return match.toss.winner.toString();
  })();

  const battingFirst = match.toss.decision === 'bat'
    ? (typeof match.toss.winner === 'object' ? match.toss.winner._id : match.toss.winner)
    : (winnerIdStr === team1Id ? match.team2._id : match.team1._id);

  const battingFirstIdStr = typeof battingFirst === 'object' ? battingFirst._id?.toString() : battingFirst.toString();
  const bowlingFirst = battingFirstIdStr === team1Id ? match.team2._id : match.team1._id;

  // Initialize first innings
  match.innings1 = {
    battingTeam: battingFirst,
    bowlingTeam: bowlingFirst,
    totalRuns: 0,
    totalWickets: 0,
    totalOvers: 0,
    totalBalls: 0,
    extras: { total: 0, wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0 },
    batting: [],
    bowling: [],
    fallOfWickets: [],
    balls: []
  };

  match.status = 'live';
  match.startTime = new Date();
  match.currentInnings = 1;

  await match.save();

  // Fetch match with populated inning teams
  const populatedMatch = await Match.findById(match._id)
    .populate('team1', 'name shortName logo primaryColor')
    .populate('team2', 'name shortName logo primaryColor')
    .populate('toss.winner', 'name shortName')
    .populate('innings1.battingTeam', 'name shortName')
    .populate('innings1.bowlingTeam', 'name shortName');

  // Emit socket event
  const io = req.app.get('io');
  io.to(`match:${match._id}`).emit('match:started', {
    matchId: match._id,
    battingTeam: battingFirst,
    bowlingTeam: bowlingFirst
  });

  res.json({
    success: true,
    data: populatedMatch
  });
});

// @desc    Set match result (admin override)
// @route   PUT /api/matches/:id/result
// @access  Private/Admin
exports.setResult = asyncHandler(async (req, res) => {
  const { winnerId, winType, winMargin, description } = req.body;
  const match = await Match.findById(req.params.id);

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  match.result = {
    winner: winnerId,
    winType,
    winMargin,
    description,
    isOverridden: true
  };
  match.status = 'completed';
  match.endTime = new Date();

  await match.save();

  // Update team stats
  await updateTeamStats(match);

  res.json({
    success: true,
    data: match
  });
});

// @desc    Set man of the match
// @route   PUT /api/matches/:id/mom
// @access  Private/Admin or Scorer
exports.setManOfTheMatch = asyncHandler(async (req, res) => {
  const { playerId, reason } = req.body;
  const match = await Match.findById(req.params.id);

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  // Validate player played in this match
  const playerInMatch = [...match.playingXI.team1, ...match.playingXI.team2]
    .some(p => p.toString() === playerId);

  if (!playerInMatch) {
    return res.status(400).json({
      success: false,
      error: 'Player must be in the playing XI'
    });
  }

  match.manOfTheMatch = {
    player: playerId,
    reason: reason,
    isAutoCalculated: false
  };

  await match.save();

  // Update player stats
  const player = await Player.findById(playerId);
  player.stats.manOfTheMatch += 1;
  await player.save();

  const populatedMatch = await Match.findById(match._id)
    .populate('manOfTheMatch.player', 'name photo team');

  res.json({
    success: true,
    data: populatedMatch.manOfTheMatch
  });
});

// @desc    Abandon match
// @route   PUT /api/matches/:id/abandon
// @access  Private/Admin
exports.abandonMatch = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const match = await Match.findById(req.params.id);

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  if (match.status === 'completed') {
    return res.status(400).json({
      success: false,
      error: 'Cannot abandon a completed match'
    });
  }

  match.status = 'abandoned';
  match.result = {
    winType: 'abandoned',
    description: reason || 'Match abandoned'
  };
  match.endTime = new Date();

  await match.save();

  // Update team stats (no result for both)
  const team1 = await Team.findById(match.team1);
  const team2 = await Team.findById(match.team2);

  if (team1) {
    team1.stats.played += 1;
    team1.stats.noResult += 1;
    team1.stats.points += 1;
    await team1.save();
  }

  if (team2) {
    team2.stats.played += 1;
    team2.stats.noResult += 1;
    team2.stats.points += 1;
    await team2.save();
  }

  // Emit socket event
  const io = req.app.get('io');
  io.to(`match:${match._id}`).emit('match:abandoned', {
    matchId: match._id,
    reason
  });

  res.json({
    success: true,
    data: match
  });
});

// Helper function to update team stats after match
async function updateTeamStats(match) {
  if (!match.result.winner && match.result.winType !== 'tie') return;

  const team1 = await Team.findById(match.team1);
  const team2 = await Team.findById(match.team2);

  // Calculate overs played (for NRR)
  const team1Batting = match.innings1.battingTeam.equals(match.team1)
    ? match.innings1 : match.innings2;
  const team2Batting = match.innings1.battingTeam.equals(match.team2)
    ? match.innings1 : match.innings2;

  const team1Overs = team1Batting ?
    team1Batting.totalOvers + (team1Batting.totalBalls % 6) / 6 : 0;
  const team2Overs = team2Batting ?
    team2Batting.totalOvers + (team2Batting.totalBalls % 6) / 6 : 0;

  // Update team1 stats
  if (team1) {
    const result = match.result.winner?.equals(team1._id) ? 'win' :
      (match.result.winType === 'tie' ? 'tie' : 'loss');

    await team1.updateStats({
      result,
      runsScored: team1Batting?.totalRuns || 0,
      runsConceded: team2Batting?.totalRuns || 0,
      oversPlayed: team1Overs,
      oversBowled: team2Overs
    });
  }

  // Update team2 stats
  if (team2) {
    const result = match.result.winner?.equals(team2._id) ? 'win' :
      (match.result.winType === 'tie' ? 'tie' : 'loss');

    await team2.updateStats({
      result,
      runsScored: team2Batting?.totalRuns || 0,
      runsConceded: team1Batting?.totalRuns || 0,
      oversPlayed: team2Overs,
      oversBowled: team1Overs
    });
  }
}
