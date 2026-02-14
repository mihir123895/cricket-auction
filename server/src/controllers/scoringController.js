const Match = require('../models/Match');
const Player = require('../models/Player');
const Team = require('../models/Team');
const Tournament = require('../models/Tournament');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Setup innings - set openers and bowler
// @route   POST /api/scoring/:matchId/setup-innings
// @access  Private/Admin or Scorer
exports.setupInnings = asyncHandler(async (req, res) => {
  const { strikerId, nonStrikerId, bowlerId } = req.body;
  const match = await Match.findById(req.params.matchId);

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  if (match.status !== 'live') {
    return res.status(400).json({
      success: false,
      error: 'Match is not live'
    });
  }

  const innings = match.currentInnings === 1 ? match.innings1 : match.innings2;
  
  if (!innings) {
    return res.status(400).json({
      success: false,
      error: 'Innings not initialized'
    });
  }

  // Validate players
  const striker = await Player.findById(strikerId);
  const nonStriker = await Player.findById(nonStrikerId);
  const bowler = await Player.findById(bowlerId);

  if (!striker || !nonStriker || !bowler) {
    return res.status(404).json({
      success: false,
      error: 'One or more players not found'
    });
  }

  // Initialize batting entries
  innings.batting = [
    {
      player: strikerId,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      strikeRate: 0,
      isOut: false,
      isOnStrike: true,
      isBatting: true,
      battingOrder: 1
    },
    {
      player: nonStrikerId,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      strikeRate: 0,
      isOut: false,
      isOnStrike: false,
      isBatting: true,
      battingOrder: 2
    }
  ];

  // Initialize bowling entry
  innings.bowling = [
    {
      player: bowlerId,
      overs: 0,
      balls: 0,
      maidens: 0,
      runs: 0,
      wickets: 0,
      economy: 0,
      wides: 0,
      noBalls: 0,
      dotBalls: 0,
      isBowling: true
    }
  ];

  innings.currentBatsmen = {
    striker: strikerId,
    nonStriker: nonStrikerId
  };
  innings.currentBowler = bowlerId;

  await match.save();

  // Emit socket event
  const io = req.app.get('io');
  io.to(`match:${match._id}`).emit('match:innings_setup', {
    innings: match.currentInnings,
    striker,
    nonStriker,
    bowler
  });

  res.json({
    success: true,
    data: {
      innings: match.currentInnings,
      batting: innings.batting,
      bowling: innings.bowling
    }
  });
});

// @desc    Record a ball
// @route   POST /api/scoring/:matchId/ball
// @access  Private/Admin or Scorer
exports.recordBall = asyncHandler(async (req, res) => {
  const { runs = 0, extras = { type: 'none', runs: 0 }, commentary } = req.body;
  const match = await Match.findById(req.params.matchId);

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  if (match.status !== 'live') {
    return res.status(400).json({
      success: false,
      error: 'Match is not live'
    });
  }

  const innings = match.currentInnings === 1 ? match.innings1 : match.innings2;
  
  // Get current batsmen and bowler
  const strikerEntry = innings.batting.find(b => b.isOnStrike && b.isBatting);
  const bowlerEntry = innings.bowling.find(b => b.isBowling);

  if (!strikerEntry || !bowlerEntry) {
    return res.status(400).json({
      success: false,
      error: 'Batsmen or bowler not set'
    });
  }

  // Create ball record
  const ball = {
    over: innings.totalOvers,
    ball: innings.totalBalls % 6 + 1,
    batsman: innings.currentBatsmen.striker,
    nonStriker: innings.currentBatsmen.nonStriker,
    bowler: innings.currentBowler,
    runs: runs,
    extras: extras,
    isWicket: false,
    isFour: runs === 4,
    isSix: runs === 6,
    commentary: commentary
  };

  // Calculate total runs for this ball
  const totalBallRuns = runs + (extras.runs || 0);
  let isLegalDelivery = true;

  // Handle extras
  if (extras.type === 'wide' || extras.type === 'noball') {
    isLegalDelivery = false;
    innings.extras[extras.type === 'wide' ? 'wides' : 'noBalls'] += extras.runs || 1;
    bowlerEntry[extras.type === 'wide' ? 'wides' : 'noBalls'] += 1;
  } else if (extras.type === 'bye') {
    innings.extras.byes += extras.runs || 0;
  } else if (extras.type === 'legbye') {
    innings.extras.legByes += extras.runs || 0;
  }

  innings.extras.total += extras.runs || 0;

  // Update batsman stats (only for runs off bat)
  if (extras.type !== 'bye' && extras.type !== 'legbye' && extras.type !== 'wide') {
    strikerEntry.runs += runs;
    if (runs === 4) strikerEntry.fours += 1;
    if (runs === 6) strikerEntry.sixes += 1;
  }

  // Update balls faced (only for legal deliveries, not wides)
  if (extras.type !== 'wide') {
    strikerEntry.balls += 1;
  }

  // Update bowler stats
  bowlerEntry.runs += totalBallRuns;
  if (isLegalDelivery) {
    bowlerEntry.balls += 1;
    if (totalBallRuns === 0) bowlerEntry.dotBalls += 1;
  }

  // Update innings totals
  innings.totalRuns += totalBallRuns;
  
  if (isLegalDelivery) {
    innings.totalBalls += 1;
    
    // Check for over completion
    if (innings.totalBalls % 6 === 0) {
      innings.totalOvers += 1;
      bowlerEntry.overs = Math.floor(bowlerEntry.balls / 6);
      
      // Check for maiden over
      const overBalls = innings.balls.slice(-6);
      const overRuns = overBalls.reduce((sum, b) => sum + b.runs + (b.extras?.runs || 0), 0);
      if (overRuns === 0) {
        bowlerEntry.maidens += 1;
      }
    }
  }

  // Calculate run rate
  const totalOvers = innings.totalOvers + (innings.totalBalls % 6) / 6;
  innings.runRate = totalOvers > 0 ? parseFloat((innings.totalRuns / totalOvers).toFixed(2)) : 0;

  // Calculate strike rate
  strikerEntry.strikeRate = strikerEntry.balls > 0 
    ? parseFloat(((strikerEntry.runs / strikerEntry.balls) * 100).toFixed(2)) 
    : 0;

  // Calculate economy
  const bowlerOvers = bowlerEntry.overs + (bowlerEntry.balls % 6) / 6;
  bowlerEntry.economy = bowlerOvers > 0 
    ? parseFloat((bowlerEntry.runs / bowlerOvers).toFixed(2)) 
    : 0;

  // Strike rotation
  if ((runs + (extras.runs || 0)) % 2 === 1 && extras.type !== 'wide') {
    // Swap strike
    const temp = innings.currentBatsmen.striker;
    innings.currentBatsmen.striker = innings.currentBatsmen.nonStriker;
    innings.currentBatsmen.nonStriker = temp;
    
    innings.batting.forEach(b => {
      if (b.isBatting) {
        b.isOnStrike = !b.isOnStrike;
      }
    });
  }

  // Add ball to history
  innings.balls.push(ball);

  // Check for innings completion
  const inningsComplete = checkInningsCompletion(match, innings);

  await match.save();

  // Emit socket event
  const io = req.app.get('io');
  const matchData = {
    ball,
    score: {
      runs: innings.totalRuns,
      wickets: innings.totalWickets,
      overs: `${innings.totalOvers}.${innings.totalBalls % 6}`
    },
    striker: strikerEntry,
    bowler: bowlerEntry,
    inningsComplete
  };
  
  io.to(`match:${match._id}`).emit('match:ball', matchData);

  // Emit specific cricket event for OBS overlay
  if (ball.isSix) {
    io.to(`match:${match._id}`).emit('cricket:6', { type: '6', match: matchData });
  } else if (ball.isFour) {
    io.to(`match:${match._id}`).emit('cricket:4', { type: '4', match: matchData });
  }

  // Emit cricket event for extras (wide, noball)
  if (extras.type === 'wide') {
    io.to(`match:${match._id}`).emit('cricket:wide', { type: 'wide', match: matchData });
  } else if (extras.type === 'noball') {
    io.to(`match:${match._id}`).emit('cricket:noball', { type: 'noball', match: matchData });
  }

  res.json({
    success: true,
    data: {
      ball,
      score: {
        runs: innings.totalRuns,
        wickets: innings.totalWickets,
        overs: `${innings.totalOvers}.${innings.totalBalls % 6}`
      },
      inningsComplete
    }
  });
});

// @desc    Record wicket
// @route   POST /api/scoring/:matchId/wicket
// @access  Private/Admin or Scorer
exports.recordWicket = asyncHandler(async (req, res) => {
  const { 
    dismissalType, 
    fielderId, 
    assistedById,
    runs = 0,
    extras = { type: 'none', runs: 0 },
    newBatsmanId
  } = req.body;
  
  const match = await Match.findById(req.params.matchId);

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  const innings = match.currentInnings === 1 ? match.innings1 : match.innings2;
  const strikerEntry = innings.batting.find(b => b.isOnStrike && b.isBatting);
  const bowlerEntry = innings.bowling.find(b => b.isBowling);

  // Determine who is out (striker for most dismissals, could be non-striker for run out)
  let playerOutId = innings.currentBatsmen.striker;
  if (dismissalType === 'run_out' && req.body.playerOutId) {
    playerOutId = req.body.playerOutId;
  }

  const playerOutEntry = innings.batting.find(
    b => b.player.toString() === playerOutId.toString()
  );

  if (!playerOutEntry) {
    return res.status(400).json({
      success: false,
      error: 'Batsman not found'
    });
  }

  // Create ball record with wicket
  const ball = {
    over: innings.totalOvers,
    ball: innings.totalBalls % 6 + 1,
    batsman: innings.currentBatsmen.striker,
    nonStriker: innings.currentBatsmen.nonStriker,
    bowler: innings.currentBowler,
    runs: runs,
    extras: extras,
    isWicket: true,
    wicket: {
      type: dismissalType,
      playerOut: playerOutId,
      fielder: fielderId,
      assistedBy: assistedById
    }
  };

  // Update out batsman
  playerOutEntry.isOut = true;
  playerOutEntry.isBatting = false;
  playerOutEntry.dismissal = {
    type: dismissalType,
    bowler: ['bowled', 'caught', 'lbw', 'stumped', 'hit_wicket'].includes(dismissalType) 
      ? innings.currentBowler : null,
    fielder: fielderId
  };

  // Add runs before wicket
  if (runs > 0 || extras.runs > 0) {
    const totalBallRuns = runs + (extras.runs || 0);
    innings.totalRuns += totalBallRuns;
    
    if (extras.type !== 'bye' && extras.type !== 'legbye') {
      strikerEntry.runs += runs;
    }
  }

  // Update wickets
  innings.totalWickets += 1;

  // Bowler gets wicket (not for run out, obstructing, retired)
  if (['bowled', 'caught', 'lbw', 'stumped', 'hit_wicket'].includes(dismissalType)) {
    bowlerEntry.wickets += 1;
  }

  // Update balls (not wide)
  if (extras.type !== 'wide') {
    innings.totalBalls += 1;
    if (innings.totalBalls % 6 === 0) {
      innings.totalOvers += 1;
    }
    bowlerEntry.balls += 1;
    bowlerEntry.overs = Math.floor(bowlerEntry.balls / 6);
  }

  // Add fall of wicket
  innings.fallOfWickets.push({
    wicketNumber: innings.totalWickets,
    runs: innings.totalRuns,
    overs: `${innings.totalOvers}.${innings.totalBalls % 6}`,
    player: playerOutId
  });

  // Add ball to history
  innings.balls.push(ball);

  // Check for innings completion
  const inningsComplete = innings.totalWickets >= 10 || 
    (innings.totalOvers >= match.overs);

  // Set new batsman if provided and innings not complete
  if (newBatsmanId && !inningsComplete) {
    const newBattingOrder = innings.batting.length + 1;
    
    innings.batting.push({
      player: newBatsmanId,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      strikeRate: 0,
      isOut: false,
      isOnStrike: playerOutEntry.isOnStrike,
      isBatting: true,
      battingOrder: newBattingOrder
    });

    // Update current batsmen
    if (playerOutId.toString() === innings.currentBatsmen.striker.toString()) {
      innings.currentBatsmen.striker = newBatsmanId;
    } else {
      innings.currentBatsmen.nonStriker = newBatsmanId;
    }
  }

  await match.save();

  // Emit socket event
  const io = req.app.get('io');
  const wicketData = {
    ball,
    dismissal: {
      type: dismissalType,
      playerOut: playerOutId,
      fielder: fielderId
    },
    score: {
      runs: innings.totalRuns,
      wickets: innings.totalWickets,
      overs: `${innings.totalOvers}.${innings.totalBalls % 6}`
    },
    inningsComplete
  };
  
  io.to(`match:${match._id}`).emit('match:wicket', wicketData);

  // Emit cricket event for OBS overlay
  io.to(`match:${match._id}`).emit('cricket:out', { type: 'out', match: wicketData });
  io.to(`match:${match._id}`).emit('cricket:wicket', { type: 'wicket', match: wicketData });

  // Emit best batsman after wicket
  await emitBestBatsman(req, match, innings);

  res.json({
    success: true,
    data: {
      ball,
      inningsComplete
    }
  });
});

// @desc    Set new batsman
// @route   POST /api/scoring/:matchId/new-batsman
// @access  Private/Admin or Scorer
exports.newBatsman = asyncHandler(async (req, res) => {
  const { playerId, isOnStrike = true } = req.body;
  const match = await Match.findById(req.params.matchId);

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  const innings = match.currentInnings === 1 ? match.innings1 : match.innings2;

  // Check if player already batted
  const alreadyBatted = innings.batting.find(
    b => b.player.toString() === playerId.toString()
  );

  if (alreadyBatted) {
    return res.status(400).json({
      success: false,
      error: 'Player has already batted'
    });
  }

  // Find which batsman is out
  const outBatsman = innings.batting.find(b => b.isOut && !b.isBatting);
  
  const newBattingOrder = innings.batting.length + 1;
  
  innings.batting.push({
    player: playerId,
    runs: 0,
    balls: 0,
    fours: 0,
    sixes: 0,
    strikeRate: 0,
    isOut: false,
    isOnStrike: isOnStrike,
    isBatting: true,
    battingOrder: newBattingOrder
  });

  // Update strike for other batsman
  const otherBatsman = innings.batting.find(b => b.isBatting && b.player.toString() !== playerId);
  if (otherBatsman) {
    otherBatsman.isOnStrike = !isOnStrike;
  }

  // Update current batsmen
  if (isOnStrike) {
    innings.currentBatsmen.striker = playerId;
  } else {
    innings.currentBatsmen.nonStriker = playerId;
  }

  await match.save();

  const player = await Player.findById(playerId).select('name photo');

  // Emit socket event
  const io = req.app.get('io');
  io.to(`match:${match._id}`).emit('match:new_batsman', {
    player,
    isOnStrike
  });

  // Emit best batsman after new batsman
  await emitBestBatsman(req, match, innings);

  res.json({
    success: true,
    data: { player, isOnStrike }
  });
});

// @desc    Change bowler
// @route   POST /api/scoring/:matchId/change-bowler
// @access  Private/Admin or Scorer
exports.changeBowler = asyncHandler(async (req, res) => {
  const { playerId } = req.body;
  const match = await Match.findById(req.params.matchId);

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  const innings = match.currentInnings === 1 ? match.innings1 : match.innings2;

  // Check max overs per bowler
  const existingBowlerEntry = innings.bowling.find(
    b => b.player.toString() === playerId.toString()
  );

  if (existingBowlerEntry && existingBowlerEntry.overs >= match.maxOversPerBowler) {
    return res.status(400).json({
      success: false,
      error: `Bowler has already bowled maximum ${match.maxOversPerBowler} overs`
    });
  }

  // Cannot bowl consecutive overs
  if (innings.lastBowler && innings.lastBowler.toString() === playerId.toString()) {
    return res.status(400).json({
      success: false,
      error: 'Same bowler cannot bowl consecutive overs'
    });
  }

  // Mark current bowler as not bowling
  const currentBowlerEntry = innings.bowling.find(b => b.isBowling);
  if (currentBowlerEntry) {
    currentBowlerEntry.isBowling = false;
    innings.lastBowler = currentBowlerEntry.player;
  }

  // Add or update new bowler
  if (existingBowlerEntry) {
    existingBowlerEntry.isBowling = true;
  } else {
    innings.bowling.push({
      player: playerId,
      overs: 0,
      balls: 0,
      maidens: 0,
      runs: 0,
      wickets: 0,
      economy: 0,
      wides: 0,
      noBalls: 0,
      dotBalls: 0,
      isBowling: true
    });
  }

  innings.currentBowler = playerId;

  await match.save();

  const player = await Player.findById(playerId).select('name photo');

  // Emit socket event
  const io = req.app.get('io');
  io.to(`match:${match._id}`).emit('match:bowler_change', {
    player
  });

  // Emit best batsman on bowler change (no-op usually but keeps UI synced)
  await emitBestBatsman(req, match, innings);

  res.json({
    success: true,
    data: { player }
  });
});

// @desc    Set striker and non-striker manually
// @route   POST /api/scoring/:matchId/set-strike
// @access  Private/Admin or Scorer
exports.setStrike = asyncHandler(async (req, res) => {
  const { strikerId, nonStrikerId } = req.body;
  const match = await Match.findById(req.params.matchId);

  if (!match) {
    return res.status(404).json({ success: false, error: 'Match not found' });
  }

  const innings = match.currentInnings === 1 ? match.innings1 : match.innings2;
  if (!innings) {
    return res.status(400).json({ success: false, error: 'Innings not initialized' });
  }

  const strikerEntry = innings.batting.find(b => b.player.toString() === (strikerId || '').toString());
  const nonStrikerEntry = innings.batting.find(b => b.player.toString() === (nonStrikerId || '').toString());

  if (!strikerEntry || !nonStrikerEntry) {
    return res.status(400).json({ success: false, error: 'Selected players must be currently batting' });
  }

  innings.currentBatsmen.striker = strikerId;
  innings.currentBatsmen.nonStriker = nonStrikerId;

  innings.batting.forEach(b => {
    b.isOnStrike = b.player.toString() === (strikerId || '').toString();
  });

  await match.save();

  const striker = await Player.findById(strikerId).select('name photo role');
  const nonStriker = await Player.findById(nonStrikerId).select('name photo role');

  const io = req.app.get('io');
  io.to(`match:${match._id}`).emit('match:strike_change', {
    striker,
    nonStriker
  });

  // update best batsman after manual strike change
  await emitBestBatsman(req, match, innings);

  res.json({ success: true, data: { striker, nonStriker } });
});

// @desc    End over
// @route   POST /api/scoring/:matchId/end-over
// @access  Private/Admin or Scorer
exports.endOver = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.matchId);

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  const innings = match.currentInnings === 1 ? match.innings1 : match.innings2;

  // Swap strike at end of over
  const temp = innings.currentBatsmen.striker;
  innings.currentBatsmen.striker = innings.currentBatsmen.nonStriker;
  innings.currentBatsmen.nonStriker = temp;

  innings.batting.forEach(b => {
    if (b.isBatting) {
      b.isOnStrike = !b.isOnStrike;
    }
  });

  await match.save();

  // Emit socket event
  const io = req.app.get('io');
  io.to(`match:${match._id}`).emit('match:over_complete', {
    over: innings.totalOvers,
    score: {
      runs: innings.totalRuns,
      wickets: innings.totalWickets
    }
  });

  // Emit best batsman after over completion
  await emitBestBatsman(req, match, innings);

  res.json({
    success: true,
    message: 'Over ended, strike swapped'
  });
});

// @desc    End innings
// @route   POST /api/scoring/:matchId/end-innings
// @access  Private/Admin or Scorer
exports.endInnings = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.matchId);

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  const innings = match.currentInnings === 1 ? match.innings1 : match.innings2;
  innings.isComplete = true;

  // Update player stats
  await updatePlayerStats(innings);

  if (match.currentInnings === 1) {
    // Setup second innings
    match.currentInnings = 2;
    match.status = 'innings_break';
    
    // Set target
    match.target = {
      runs: innings.totalRuns + 1
    };

    // Initialize second innings
    match.innings2 = {
      battingTeam: innings.bowlingTeam,
      bowlingTeam: innings.battingTeam,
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

    await match.save();

    // Emit socket event
    const io = req.app.get('io');
    io.to(`match:${match._id}`).emit('match:innings_break', {
      firstInningsScore: innings.totalRuns,
      target: match.target.runs
    });

    res.json({
      success: true,
      data: {
        message: 'First innings complete',
        target: match.target.runs
      }
    });
  } else {
    // Match complete
    match.status = 'completed';
    match.endTime = new Date();
    
    // Determine result
    const result = match.determineResult();
    match.result = result;

    await match.save();

    // Update team stats
    await updateTeamStats(match);

    // Update player stats for second innings
    await updatePlayerStats(match.innings2);

    // Calculate and set MOM if not already set
    if (!match.manOfTheMatch?.player) {
      const mom = await calculateManOfTheMatch(match);
      if (mom) {
        match.manOfTheMatch = {
          player: mom._id,
          isAutoCalculated: true
        };
        mom.stats.manOfTheMatch += 1;
        await mom.save();
        await match.save();
      }
    }

    // Update tournament stats
    await updateTournamentStats(match);

    // Emit socket event
    const io = req.app.get('io');
    io.to(`match:${match._id}`).emit('match:completed', {
      result: match.result
    });

    res.json({
      success: true,
      data: {
        message: 'Match complete',
        result: match.result
      }
    });
  }
});

// @desc    Undo last ball
// @route   POST /api/scoring/:matchId/undo
// @access  Private/Admin or Scorer
exports.undoLastBall = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.matchId);

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  const innings = match.currentInnings === 1 ? match.innings1 : match.innings2;
  
  if (innings.balls.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'No balls to undo'
    });
  }

  const lastBall = innings.balls.pop();

  // Reverse the ball effects
  const totalBallRuns = lastBall.runs + (lastBall.extras?.runs || 0);
  innings.totalRuns -= totalBallRuns;

  // Reverse extras
  if (lastBall.extras?.type === 'wide') {
    innings.extras.wides -= lastBall.extras.runs || 1;
  } else if (lastBall.extras?.type === 'noball') {
    innings.extras.noBalls -= lastBall.extras.runs || 1;
  } else if (lastBall.extras?.type === 'bye') {
    innings.extras.byes -= lastBall.extras.runs || 0;
  } else if (lastBall.extras?.type === 'legbye') {
    innings.extras.legByes -= lastBall.extras.runs || 0;
  }

  innings.extras.total -= lastBall.extras?.runs || 0;

  // Reverse batsman stats
  const batsmanEntry = innings.batting.find(
    b => b.player.toString() === lastBall.batsman.toString()
  );
  if (batsmanEntry && lastBall.extras?.type !== 'bye' && lastBall.extras?.type !== 'legbye') {
    batsmanEntry.runs -= lastBall.runs;
    if (lastBall.isFour) batsmanEntry.fours -= 1;
    if (lastBall.isSix) batsmanEntry.sixes -= 1;
  }

  // Reverse balls faced
  if (batsmanEntry && lastBall.extras?.type !== 'wide') {
    batsmanEntry.balls -= 1;
    batsmanEntry.strikeRate = batsmanEntry.balls > 0 
      ? parseFloat(((batsmanEntry.runs / batsmanEntry.balls) * 100).toFixed(2)) 
      : 0;
  }

  // Reverse bowler stats
  const bowlerEntry = innings.bowling.find(
    b => b.player.toString() === lastBall.bowler.toString()
  );
  if (bowlerEntry) {
    bowlerEntry.runs -= totalBallRuns;
    
    if (lastBall.extras?.type !== 'wide' && lastBall.extras?.type !== 'noball') {
      bowlerEntry.balls -= 1;
      if (innings.totalBalls % 6 === 0 && innings.totalBalls > 0) {
        bowlerEntry.overs = Math.floor(bowlerEntry.balls / 6);
      }
    }

    const bowlerOvers = bowlerEntry.overs + (bowlerEntry.balls % 6) / 6;
    bowlerEntry.economy = bowlerOvers > 0 
      ? parseFloat((bowlerEntry.runs / bowlerOvers).toFixed(2)) 
      : 0;
  }

  // Reverse ball count
  if (lastBall.extras?.type !== 'wide' && lastBall.extras?.type !== 'noball') {
    innings.totalBalls -= 1;
    if (innings.totalBalls < 0) innings.totalBalls = 0;
    
    if (innings.totalBalls % 6 === 5) {
      innings.totalOvers -= 1;
      if (innings.totalOvers < 0) innings.totalOvers = 0;
    }
  }

  // Reverse wicket if applicable
  if (lastBall.isWicket) {
    innings.totalWickets -= 1;
    innings.fallOfWickets.pop();
    
    // Restore batsman
    const outBatsmanEntry = innings.batting.find(
      b => b.player.toString() === lastBall.wicket.playerOut.toString()
    );
    if (outBatsmanEntry) {
      outBatsmanEntry.isOut = false;
      outBatsmanEntry.isBatting = true;
      outBatsmanEntry.dismissal = undefined;
    }

    // Remove new batsman if added
    if (innings.batting.length > 2) {
      const lastBatsman = innings.batting[innings.batting.length - 1];
      if (!lastBatsman.isOut && lastBatsman.balls === 0) {
        innings.batting.pop();
      }
    }

    // Reverse bowler wicket
    if (bowlerEntry && ['bowled', 'caught', 'lbw', 'stumped', 'hit_wicket'].includes(lastBall.wicket.type)) {
      bowlerEntry.wickets -= 1;
    }
  }

  // Reverse strike rotation
  if ((lastBall.runs + (lastBall.extras?.runs || 0)) % 2 === 1 && lastBall.extras?.type !== 'wide') {
    const temp = innings.currentBatsmen.striker;
    innings.currentBatsmen.striker = innings.currentBatsmen.nonStriker;
    innings.currentBatsmen.nonStriker = temp;
    
    innings.batting.forEach(b => {
      if (b.isBatting) {
        b.isOnStrike = !b.isOnStrike;
      }
    });
  }

  // Recalculate run rate
  const totalOvers = innings.totalOvers + (innings.totalBalls % 6) / 6;
  innings.runRate = totalOvers > 0 ? parseFloat((innings.totalRuns / totalOvers).toFixed(2)) : 0;

  await match.save();

  // Emit socket event
  const io = req.app.get('io');
  io.to(`match:${match._id}`).emit('match:undo', {
    score: {
      runs: innings.totalRuns,
      wickets: innings.totalWickets,
      overs: `${innings.totalOvers}.${innings.totalBalls % 6}`
    }
  });

  // Emit best batsman after undo
  await emitBestBatsman(req, match, innings);

  res.json({
    success: true,
    message: 'Last ball undone'
  });
});

// @desc    Retire batsman
// @route   POST /api/scoring/:matchId/retire
// @access  Private/Admin or Scorer
exports.retireBatsman = asyncHandler(async (req, res) => {
  const { playerId, retireType = 'retired' } = req.body;
  const match = await Match.findById(req.params.matchId);

  if (!match) {
    return res.status(404).json({
      success: false,
      error: 'Match not found'
    });
  }

  const innings = match.currentInnings === 1 ? match.innings1 : match.innings2;
  const batsmanEntry = innings.batting.find(
    b => b.player.toString() === playerId.toString() && b.isBatting
  );

  if (!batsmanEntry) {
    return res.status(400).json({
      success: false,
      error: 'Batsman not found or not currently batting'
    });
  }

  batsmanEntry.isBatting = false;
  batsmanEntry.isOut = retireType === 'retired_out';
  batsmanEntry.dismissal = {
    type: retireType
  };

  if (retireType === 'retired_out') {
    innings.totalWickets += 1;
  }

  await match.save();

  res.json({
    success: true,
    message: `Batsman retired ${retireType === 'retired_out' ? 'out' : 'hurt'}`
  });
});

// Helper function to check innings completion
function checkInningsCompletion(match, innings) {
  if (innings.totalWickets >= 10) return true;
  if (innings.totalOvers >= match.overs) return true;
  
  // Check target (second innings)
  if (match.currentInnings === 2 && match.target) {
    if (innings.totalRuns >= match.target.runs) return true;
  }
  
  return false;
}

// Helper function to update player stats after innings
async function updatePlayerStats(innings) {
  // Update batting stats
  for (const entry of innings.batting) {
    await Player.findByIdAndUpdate(entry.player, {
      $inc: {
        'stats.matches': 0, // Will be incremented once per match, not per innings
        'stats.innings': 1,
        'stats.runs': entry.runs,
        'stats.ballsFaced': entry.balls,
        'stats.fours': entry.fours,
        'stats.sixes': entry.sixes,
        'stats.notOuts': entry.isOut ? 0 : 1
      }
    });

    const player = await Player.findById(entry.player);
    
    // Update highest score
    if (entry.runs > player.stats.highestScore) {
      player.stats.highestScore = entry.runs;
      player.stats.isHighestNotOut = !entry.isOut;
    }
    
    // 50s and 100s
    if (entry.runs >= 100) player.stats.hundreds += 1;
    else if (entry.runs >= 50) player.stats.fifties += 1;
    
    // Ducks
    if (entry.runs === 0 && entry.isOut) player.stats.ducks += 1;
    
    player.calculateStats();
    await player.save();
  }

  // Update bowling stats
  for (const entry of innings.bowling) {
    const player = await Player.findById(entry.player);
    
    player.stats.ballsBowled += entry.balls;
    player.stats.oversBowled = Math.floor(player.stats.ballsBowled / 6);
    player.stats.runsConceded += entry.runs;
    player.stats.wickets += entry.wickets;
    player.stats.maidens += entry.maidens;
    player.stats.wides += entry.wides;
    player.stats.noBalls += entry.noBalls;
    
    // Update best bowling
    if (entry.wickets > player.stats.bestBowlingWickets ||
        (entry.wickets === player.stats.bestBowlingWickets && 
         entry.runs < player.stats.bestBowlingRuns)) {
      player.stats.bestBowlingWickets = entry.wickets;
      player.stats.bestBowlingRuns = entry.runs;
    }
    
    if (entry.wickets >= 5) player.stats.fiveWickets += 1;
    else if (entry.wickets >= 4) player.stats.fourWickets += 1;
    
    player.calculateStats();
    await player.save();
  }
}

// Helper function to update team stats
async function updateTeamStats(match) {
  const team1 = await Team.findById(match.team1);
  const team2 = await Team.findById(match.team2);

  const team1Batting = match.innings1.battingTeam.equals(match.team1) 
    ? match.innings1 : match.innings2;
  const team2Batting = match.innings1.battingTeam.equals(match.team2) 
    ? match.innings1 : match.innings2;

  const team1Overs = team1Batting ? 
    team1Batting.totalOvers + (team1Batting.totalBalls % 6) / 6 : 0;
  const team2Overs = team2Batting ? 
    team2Batting.totalOvers + (team2Batting.totalBalls % 6) / 6 : 0;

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

// Helper function to calculate man of the match
async function calculateManOfTheMatch(match) {
  const allPlayerIds = [
    ...match.playingXI.team1,
    ...match.playingXI.team2
  ];

  const players = await Player.find({ _id: { $in: allPlayerIds } });

  let bestPlayer = null;
  let bestPoints = 0;

  for (const player of players) {
    let points = 0;
    
    // Check both innings for this player's performance
    const innings = [match.innings1, match.innings2];
    
    for (const inn of innings) {
      // Batting points
      const batting = inn.batting.find(b => b.player.equals(player._id));
      if (batting) {
        points += batting.runs * 1;
        points += batting.fours * 1;
        points += batting.sixes * 2;
        if (batting.runs >= 50) points += 20;
        if (batting.runs >= 100) points += 50;
        if (batting.strikeRate >= 150) points += 10;
      }
      
      // Bowling points
      const bowling = inn.bowling.find(b => b.player.equals(player._id));
      if (bowling) {
        points += bowling.wickets * 25;
        if (bowling.wickets >= 3) points += 15;
        if (bowling.wickets >= 5) points += 30;
        if (bowling.economy < 6) points += 10;
        points += bowling.maidens * 10;
      }
    }
    
    if (points > bestPoints) {
      bestPoints = points;
      bestPlayer = player;
    }
  }

  return bestPlayer;
}

// Helper function to update tournament stats
async function updateTournamentStats(match) {
  const tournament = await Tournament.findById(match.tournament);
  if (!tournament) return;

  tournament.statsCache.completedMatches += 1;
  tournament.statsCache.totalRuns += (match.innings1?.totalRuns || 0) + (match.innings2?.totalRuns || 0);
  tournament.statsCache.totalWickets += (match.innings1?.totalWickets || 0) + (match.innings2?.totalWickets || 0);

  // Update Orange Cap (top scorer)
  const topScorer = await Player.findOne({ tournament: tournament._id })
    .sort({ 'stats.runs': -1 })
    .limit(1);
  
  if (topScorer) {
    tournament.awards.orangeCap = {
      player: topScorer._id,
      runs: topScorer.stats.runs
    };
  }

  // Update Purple Cap (top wicket taker)
  const topWicketTaker = await Player.findOne({ tournament: tournament._id })
    .sort({ 'stats.wickets': -1 })
    .limit(1);
  
  if (topWicketTaker) {
    tournament.awards.purpleCap = {
      player: topWicketTaker._id,
      wickets: topWicketTaker.stats.wickets
    };
  }

  await tournament.save();
}


// Helper: compute best batsman among current two batsmen (striker/non-striker)
async function computeBestBatsmanForInnings(innings) {
  if (!innings || !innings.currentBatsmen) return null;
  const strikerId = innings.currentBatsmen.striker;
  const nonStrikerId = innings.currentBatsmen.nonStriker;

  const strikerEntry = innings.batting.find(b => b.player.toString() === (strikerId || '').toString());
  const nonStrikerEntry = innings.batting.find(b => b.player.toString() === (nonStrikerId || '').toString());

  const candidates = [];
  if (strikerEntry) candidates.push(strikerEntry);
  if (nonStrikerEntry && nonStrikerEntry.player.toString() !== strikerEntry?.player.toString()) candidates.push(nonStrikerEntry);
  if (candidates.length === 0) return null;

  // scoring: primarily runs, then strikeRate, then boundaries (fours + sixes)
  candidates.sort((a, b) => {
    if ((b.runs || 0) !== (a.runs || 0)) return (b.runs || 0) - (a.runs || 0);
    if ((b.strikeRate || 0) !== (a.strikeRate || 0)) return (b.strikeRate || 0) - (a.strikeRate || 0);
    const bBound = (b.fours || 0) + (b.sixes || 0);
    const aBound = (a.fours || 0) + (a.sixes || 0);
    return bBound - aBound;
  });

  const bestEntry = candidates[0];
  const player = await Player.findById(bestEntry.player).select('name photo');
  return {
    player,
    stats: {
      runs: bestEntry.runs || 0,
      balls: bestEntry.balls || 0,
      strikeRate: bestEntry.strikeRate || 0,
      fours: bestEntry.fours || 0,
      sixes: bestEntry.sixes || 0
    }
  };
}

// Emit best batsman (considers override stored in innings.bestBatsmanOverride)
async function emitBestBatsman(req, match, innings) {
  try {
    const io = req.app.get('io');
    if (!innings) return;

    if (innings.bestBatsmanOverride) {
      const p = await Player.findById(innings.bestBatsmanOverride).select('name photo');
      io.to(`match:${match._id}`).emit('match:best_batsman', {
        bestBatsman: { player: p, stats: {} },
        override: true
      });
      return;
    }

    const best = await computeBestBatsmanForInnings(innings);
    io.to(`match:${match._id}`).emit('match:best_batsman', {
      bestBatsman: best,
      override: false
    });
  } catch (err) {
    console.error('emitBestBatsman error', err);
  }
}

// @desc    Set manual best batsman override
// @route   POST /api/scoring/:matchId/best-batsman
// @access  Private/Admin or Scorer
exports.setBestBatsman = asyncHandler(async (req, res) => {
  const { playerId } = req.body;
  const match = await Match.findById(req.params.matchId);
  if (!match) return res.status(404).json({ success: false, error: 'Match not found' });
  const innings = match.currentInnings === 1 ? match.innings1 : match.innings2;
  if (!innings) return res.status(400).json({ success: false, error: 'Innings not initialized' });

  const battingEntry = innings.batting.find(b => b.player.toString() === (playerId || '').toString());
  if (!battingEntry) return res.status(400).json({ success: false, error: 'Player not currently batting' });

  innings.bestBatsmanOverride = playerId;
  await match.save();

  await emitBestBatsman(req, match, innings);

  res.json({ success: true, data: { override: playerId } });
});

// @desc    Clear manual best batsman override
// @route   DELETE /api/scoring/:matchId/best-batsman
// @access  Private/Admin or Scorer
exports.clearBestBatsman = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.matchId);
  if (!match) return res.status(404).json({ success: false, error: 'Match not found' });
  const innings = match.currentInnings === 1 ? match.innings1 : match.innings2;
  if (!innings) return res.status(400).json({ success: false, error: 'Innings not initialized' });

  innings.bestBatsmanOverride = null;
  await match.save();

  await emitBestBatsman(req, match, innings);

  res.json({ success: true, data: { override: null } });
});
