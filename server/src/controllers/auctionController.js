const Auction = require('../models/Auction');
const Tournament = require('../models/Tournament');
const Team = require('../models/Team');
const Player = require('../models/Player');
const { asyncHandler } = require('../middleware/errorHandler');

// @desc    Get auction for tournament
// @route   GET /api/auctions/tournament/:tournamentId
// @access  Public
exports.getAuction = asyncHandler(async (req, res) => {
  const auction = await Auction.findOne({ tournament: req.params.tournamentId })
    .populate('currentPlayer', 'name photo role location basePrice')
    .populate('auctioneer', 'name')
    .populate({
      path: 'currentPlayerEntry.currentBidder',
      select: 'name shortName logo'
    })
    .populate({
      path: 'teamPurses.team',
      select: 'name shortName logo primaryColor'
    })
    .populate({
      path: 'tournament',
      select: 'name logo banner'
    });

  if (!auction) {
    return res.status(404).json({
      success: false,
      error: 'Auction not found. Please initialize the auction first.'
    });
  }

  res.json({
    success: true,
    data: auction
  });
});

// @desc    Get auction for OBS overlay (PUBLIC, REAL-TIME DATA)
// @route   GET /api/auctions/overlay/:tournamentId
// @access  Public (no auth required for OBS)
exports.getAuctionOverlay = asyncHandler(async (req, res) => {
  const auction = await Auction.findOne({ tournament: req.params.tournamentId })
    .populate({
      path: 'currentPlayer',
      select: 'name photo age role location basePrice'
    })
    .populate({
      path: 'currentPlayerEntry.currentBidder',
      select: 'name shortName logo'
    })
    .populate({
      path: 'tournament',
      select: 'name logo banner'
    });

  if (!auction) {
    return res.status(404).json({
      success: false,
      error: 'Auction not found'
    });
  }

  res.json({
    success: true,
    data: auction
  });
});

// @desc    Get auction status (lightweight)
// @route   GET /api/auctions/tournament/:tournamentId/status
// @access  Public
exports.getAuctionStatus = asyncHandler(async (req, res) => {
  const auction = await Auction.findOne({ tournament: req.params.tournamentId })
    .select('status currentRound stats timer')
    .populate('currentPlayer', 'name photo role location');

  if (!auction) {
    return res.json({
      success: true,
      data: { status: 'not_initialized' }
    });
  }

  res.json({
    success: true,
    data: {
      status: auction.status,
      currentRound: auction.currentRound,
      currentPlayer: auction.currentPlayer,
      stats: auction.stats,
      timer: auction.timer
    }
  });
});

// @desc    Get auction results
// @route   GET /api/auctions/tournament/:tournamentId/results
// @access  Public
exports.getAuctionResults = asyncHandler(async (req, res) => {
  const auction = await Auction.findOne({ tournament: req.params.tournamentId });

  if (!auction) {
    return res.status(404).json({
      success: false,
      error: 'Auction not found'
    });
  }

  const soldPlayers = auction.players.filter(p => p.status === 'sold');
  const unsoldPlayers = auction.players.filter(p => p.status === 'unsold');

  // Get detailed player info
  const soldPlayerIds = soldPlayers.map(p => p.player);
  const unsoldPlayerIds = unsoldPlayers.map(p => p.player);

  const soldDetails = await Player.find({ _id: { $in: soldPlayerIds } })
    .select('name photo role location')
    .populate('team', 'name shortName logo');

  const unsoldDetails = await Player.find({ _id: { $in: unsoldPlayerIds } })
    .select('name photo role location');

  // Get team-wise breakdown
  const teams = await Team.find({ tournament: req.params.tournamentId })
    .select('name shortName logo budget squad')
    .populate({
      path: 'squad.player',
      select: 'name photo role'
    });

  res.json({
    success: true,
    data: {
      status: auction.status,
      stats: auction.stats,
      soldPlayers: soldDetails.map(p => {
        const auctionEntry = soldPlayers.find(
          sp => sp.player.toString() === p._id.toString()
        );
        return {
          ...p.toObject(),
          soldPrice: auctionEntry?.soldPrice,
          basePrice: auctionEntry?.basePrice
        };
      }),
      unsoldPlayers: unsoldDetails,
      teams: teams.map(t => ({
        id: t._id,
        name: t.name,
        shortName: t.shortName,
        logo: t.logo,
        budget: t.budget,
        squadSize: t.squad.length,
        squad: t.squad
      }))
    }
  });
});

// @desc    Initialize auction for tournament
// @route   POST /api/auctions/tournament/:tournamentId/initialize
// @access  Private/Admin
exports.initializeAuction = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.tournamentId);

  if (!tournament) {
    return res.status(404).json({
      success: false,
      error: 'Tournament not found'
    });
  }

  // Check if auction already exists
  let auction = await Auction.findOne({ tournament: tournament._id });
  if (auction) {
    return res.status(400).json({
      success: false,
      error: 'Auction already initialized for this tournament'
    });
  }

  // Get all available players
  const players = await Player.find({
    tournament: tournament._id,
    status: 'available'
  }).sort({ auctionOrder: 1 });

  if (players.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'No available players for auction'
    });
  }

  // Get all teams
  const teams = await Team.find({ tournament: tournament._id });
  if (teams.length < 2) {
    return res.status(400).json({
      success: false,
      error: 'At least 2 teams required for auction'
    });
  }

  // Create auction player entries
  const auctionPlayers = players.map((player, index) => ({
    player: player._id,
    basePrice: player.basePrice,
    status: 'pending',
    round: 1,
    order: index + 1
  }));

  // Create team purse entries
  const teamPurses = teams.map(team => ({
    team: team._id,
    remaining: team.budget.remaining,
    spent: team.budget.spent,
    playersCount: team.squad.length,
    canBid: true
  }));

  // Create auction
  auction = await Auction.create({
    tournament: tournament._id,
    config: {
      bidIncrements: tournament.auctionConfig.bidIncrements,
      timerDuration: 30
    },
    players: auctionPlayers,
    teamPurses,
    stats: {
      totalPlayers: players.length
    },
    auctioneer: req.user.id
  });

  // Update tournament status
  tournament.status = 'auction_live';
  await tournament.save();

  res.status(201).json({
    success: true,
    data: auction
  });
});

// @desc    Start auction
// @route   PUT /api/auctions/tournament/:tournamentId/start
// @access  Private/Admin or Auctioneer
exports.startAuction = asyncHandler(async (req, res) => {
  const auction = await Auction.findOne({ tournament: req.params.tournamentId });

  if (!auction) {
    return res.status(404).json({
      success: false,
      error: 'Auction not found'
    });
  }

  if (auction.status === 'live') {
    return res.status(400).json({
      success: false,
      error: 'Auction is already live'
    });
  }

  if (auction.status === 'completed') {
    return res.status(400).json({
      success: false,
      error: 'Auction has already been completed'
    });
  }

  auction.status = 'live';
  auction.startedAt = auction.startedAt || new Date();
  await auction.save();

  // Emit socket event
  const io = req.app.get('io');
  io.to(`auction:${req.params.tournamentId}`).emit('auction:started', {
    status: 'live',
    startedAt: auction.startedAt
  });

  res.json({
    success: true,
    data: auction
  });
});

// @desc    Pause auction
// @route   PUT /api/auctions/tournament/:tournamentId/pause
// @access  Private/Admin or Auctioneer
exports.pauseAuction = asyncHandler(async (req, res) => {
  const auction = await Auction.findOne({ tournament: req.params.tournamentId });

  if (!auction) {
    return res.status(404).json({
      success: false,
      error: 'Auction not found'
    });
  }

  if (auction.status !== 'live') {
    return res.status(400).json({
      success: false,
      error: 'Auction is not live'
    });
  }

  auction.status = 'paused';
  auction.pausedAt = new Date();
  auction.timer.isActive = false;
  await auction.save();

  // Emit socket event
  const io = req.app.get('io');
  io.to(`auction:${req.params.tournamentId}`).emit('auction:paused', {
    status: 'paused',
    pausedAt: auction.pausedAt
  });

  res.json({
    success: true,
    data: auction
  });
});

// @desc    End auction
// @route   PUT /api/auctions/tournament/:tournamentId/end
// @access  Private/Admin
exports.endAuction = asyncHandler(async (req, res) => {
  const auction = await Auction.findOne({ tournament: req.params.tournamentId });

  if (!auction) {
    return res.status(404).json({
      success: false,
      error: 'Auction not found'
    });
  }

  auction.status = 'completed';
  auction.endedAt = new Date();
  auction.timer.isActive = false;
  auction.currentPlayer = null;
  auction.currentPlayerEntry = null;

  // Mark any remaining pending players as unsold
  auction.players.forEach(p => {
    if (p.status === 'pending' || p.status === 'active') {
      p.status = 'unsold';
      auction.stats.unsoldPlayers += 1;
    }
  });

  await auction.save();

  // Update tournament
  const tournament = await Tournament.findById(req.params.tournamentId);
  if (tournament) {
    tournament.locks.auctionLocked = true;
    await tournament.save();
  }

  // Emit socket event
  const io = req.app.get('io');
  io.to(`auction:${req.params.tournamentId}`).emit('auction:ended', {
    status: 'completed',
    endedAt: auction.endedAt,
    stats: auction.stats
  });

  res.json({
    success: true,
    data: auction
  });
});

// @desc    Get next player for auction
// @route   POST /api/auctions/tournament/:tournamentId/next-player
// @access  Private/Admin or Auctioneer
exports.nextPlayer = asyncHandler(async (req, res) => {
  const auction = await Auction.findOne({ tournament: req.params.tournamentId });

  if (!auction) {
    return res.status(404).json({
      success: false,
      error: 'Auction not found'
    });
  }

  if (auction.status !== 'live') {
    return res.status(400).json({
      success: false,
      error: 'Auction is not live'
    });
  }

  // Get next pending player
  const nextPlayerEntry = auction.getNextPlayer();

  if (!nextPlayerEntry) {
    return res.json({
      success: true,
      data: null,
      message: 'No more players available for auction'
    });
  }

  // Get player details
  const player = await Player.findById(nextPlayerEntry.player)
    .select('name photo role location basePrice battingStyle bowlingStyle');

  // Set current player
  nextPlayerEntry.status = 'active';
  nextPlayerEntry.startTime = new Date();
  
  auction.currentPlayer = nextPlayerEntry.player;
  auction.currentPlayerEntry = nextPlayerEntry;
  auction.timer = {
    isActive: true,
    startedAt: new Date(),
    duration: auction.config.timerDuration,
    remainingSeconds: auction.config.timerDuration
  };

  await auction.save();

  // Emit socket event
  const io = req.app.get('io');
  io.to(`auction:${req.params.tournamentId}`).emit('auction:next_player', {
    player: player,
    basePrice: nextPlayerEntry.basePrice,
    timer: auction.timer
  });

  res.json({
    success: true,
    data: {
      player,
      basePrice: nextPlayerEntry.basePrice,
      timer: auction.timer
    }
  });
});

// @desc    Place bid
// @route   POST /api/auctions/tournament/:tournamentId/bid
// @access  Private/Admin, Auctioneer, or Team Owner
exports.placeBid = asyncHandler(async (req, res) => {
  const { teamId, amount } = req.body;
  const auction = await Auction.findOne({ tournament: req.params.tournamentId });

  if (!auction) {
    return res.status(404).json({
      success: false,
      error: 'Auction not found'
    });
  }

  if (auction.status !== 'live') {
    return res.status(400).json({
      success: false,
      error: 'Auction is not live'
    });
  }

  if (!auction.currentPlayerEntry) {
    return res.status(400).json({
      success: false,
      error: 'No active player for bidding'
    });
  }

  // Validate team can bid
  const { canBid, reason } = auction.canTeamBid(teamId, amount);
  if (!canBid) {
    return res.status(400).json({
      success: false,
      error: reason
    });
  }

  // Validate bid amount
  const currentBid = auction.currentPlayerEntry.currentBid || 
                     auction.currentPlayerEntry.basePrice;
  const minNextBid = auction.getNextBidAmount(currentBid);

  if (amount < minNextBid && auction.currentPlayerEntry.currentBid) {
    return res.status(400).json({
      success: false,
      error: `Minimum bid must be ${minNextBid}`
    });
  }

  // Get team details
  const team = await Team.findById(teamId).select('name shortName logo');

  // Add bid
  const bid = auction.addBid(teamId, amount, req.user.id);
  await auction.save();

  // Emit socket event
  const io = req.app.get('io');
  io.to(`auction:${req.params.tournamentId}`).emit('auction:bid', {
    team: team,
    amount: amount,
    timestamp: bid.timestamp,
    timer: auction.timer
  });

  res.json({
    success: true,
    data: {
      bid,
      currentBid: amount,
      currentBidder: team,
      timer: auction.timer
    }
  });
});

// @desc    Place automatic bid (team button click with auto-increment)
// @route   POST /api/auctions/tournament/:tournamentId/auto-bid
// @access  Private/Admin or Auctioneer or Team Owner
exports.placeAutomaticBid = asyncHandler(async (req, res) => {
  const { teamId } = req.body;
  const auction = await Auction.findOne({ tournament: req.params.tournamentId });

  if (!auction) {
    return res.status(404).json({
      success: false,
      error: 'Auction not found'
    });
  }

  if (auction.status !== 'live') {
    return res.status(400).json({
      success: false,
      error: 'Auction is not live'
    });
  }

  if (!auction.currentPlayerEntry) {
    return res.status(400).json({
      success: false,
      error: 'No active player for bidding'
    });
  }

  // Get current bid amount (base price if no bids yet)
  const currentBid = auction.currentPlayerEntry.currentBid || 
                     auction.currentPlayerEntry.basePrice;

  // Calculate next automatic bid amount using cricket increment logic
  const nextBidAmount = auction.getAutomaticBidAmount(currentBid);

  // Validate team can bid
  const { canBid, reason } = auction.canTeamBid(teamId, nextBidAmount);
  if (!canBid) {
    return res.status(400).json({
      success: false,
      error: reason
    });
  }

  // Get team details
  const team = await Team.findById(teamId).select('name shortName logo');

  // Add bid
  const bid = auction.addBid(teamId, nextBidAmount, req.user.id);
  await auction.save();

  // Emit socket event
  const io = req.app.get('io');
  io.to(`auction:${req.params.tournamentId}`).emit('auction:bid', {
    team: team,
    amount: nextBidAmount,
    timestamp: bid.timestamp,
    timer: auction.timer,
    isAutomaticBid: true
  });

  res.json({
    success: true,
    data: {
      bid,
      currentBid: nextBidAmount,
      currentBidder: team,
      timer: auction.timer,
      isAutomaticBid: true
    }
  });
});

// @desc    Sell current player
// @route   POST /api/auctions/tournament/:tournamentId/sell
// @access  Private/Admin or Auctioneer
exports.sellPlayer = asyncHandler(async (req, res) => {
  const auction = await Auction.findOne({ tournament: req.params.tournamentId });

  if (!auction) {
    return res.status(404).json({
      success: false,
      error: 'Auction not found'
    });
  }

  if (!auction.currentPlayerEntry || !auction.currentPlayerEntry.currentBidder) {
    return res.status(400).json({
      success: false,
      error: 'No winning bid for current player'
    });
  }

  // Validate bid is greater than base price (NOT EQUAL)
  if (auction.currentPlayerEntry.currentBid <= auction.currentPlayer.basePrice) {
    return res.status(400).json({
      success: false,
      error: `Final bid (₹${auction.currentPlayerEntry.currentBid}) must be greater than base price (₹${auction.currentPlayer.basePrice})`
    });
  }

  const entry = await auction.sellCurrentPlayer();
  await auction.save();

  // Update player
  const player = await Player.findById(entry.player);
  player.status = 'sold';
  player.soldPrice = entry.soldPrice;
  player.team = entry.soldTo;
  await player.save();

  // Update team
  const team = await Team.findById(entry.soldTo);
  await team.addPlayer(entry.player, entry.soldPrice, auction.currentRound);

  // Get updated player with team details
  const updatedPlayer = await Player.findById(entry.player)
    .populate('team', 'name shortName logo');

  // Add to activity log
  auction.activityLog.push({
    action: 'sold',
    details: {
      player: entry.player,
      team: entry.soldTo,
      price: entry.soldPrice
    },
    performedBy: req.user.id
  });
  await auction.save();

  // Emit socket event
  const io = req.app.get('io');
  io.to(`auction:${req.params.tournamentId}`).emit('auction:sold', {
    player: updatedPlayer,
    soldPrice: entry.soldPrice,
    team: team,
    stats: auction.stats,
    teamPurses: auction.teamPurses
  });

  res.json({
    success: true,
    data: {
      player: updatedPlayer,
      soldPrice: entry.soldPrice,
      team: {
        id: team._id,
        name: team.name,
        budget: team.budget
      }
    }
  });
});

// @desc    Mark current player as unsold
// @route   POST /api/auctions/tournament/:tournamentId/unsold
// @access  Private/Admin or Auctioneer
exports.markUnsold = asyncHandler(async (req, res) => {
  const auction = await Auction.findOne({ tournament: req.params.tournamentId });

  if (!auction) {
    return res.status(404).json({
      success: false,
      error: 'Auction not found'
    });
  }

  if (!auction.currentPlayerEntry) {
    return res.status(400).json({
      success: false,
      error: 'No active player'
    });
  }

  const entry = auction.markUnsold();
  await auction.save();

  // Update player
  const player = await Player.findById(entry.player);
  player.status = 'unsold';
  await player.save();

  // Add to activity log
  auction.activityLog.push({
    action: 'unsold',
    details: { player: entry.player },
    performedBy: req.user.id
  });
  await auction.save();

  // Emit socket event
  const io = req.app.get('io');
  io.to(`auction:${req.params.tournamentId}`).emit('auction:unsold', {
    player: player,
    stats: auction.stats
  });

  res.json({
    success: true,
    data: { player }
  });
});

// @desc    Skip current player
// @route   POST /api/auctions/tournament/:tournamentId/skip
// @access  Private/Admin or Auctioneer
exports.skipPlayer = asyncHandler(async (req, res) => {
  const auction = await Auction.findOne({ tournament: req.params.tournamentId });

  if (!auction) {
    return res.status(404).json({
      success: false,
      error: 'Auction not found'
    });
  }

  if (!auction.currentPlayerEntry) {
    return res.status(400).json({
      success: false,
      error: 'No active player'
    });
  }

  // Mark as skipped (will come back later)
  const entry = auction.currentPlayerEntry;
  entry.status = 'skipped';
  
  // Find in players array and update
  const playerIndex = auction.players.findIndex(
    p => p.player.toString() === entry.player.toString()
  );
  if (playerIndex !== -1) {
    auction.players[playerIndex].status = 'pending'; // Put back in queue
    auction.players[playerIndex].order = auction.players.length + 1; // Move to end
  }

  auction.currentPlayer = null;
  auction.currentPlayerEntry = null;
  auction.timer.isActive = false;

  await auction.save();

  // Emit socket event
  const io = req.app.get('io');
  io.to(`auction:${req.params.tournamentId}`).emit('auction:skipped', {
    playerId: entry.player
  });

  res.json({
    success: true,
    message: 'Player skipped and moved to end of queue'
  });
});

// @desc    Undo last action
// @route   POST /api/auctions/tournament/:tournamentId/undo
// @access  Private/Admin
exports.undoLastAction = asyncHandler(async (req, res) => {
  const auction = await Auction.findOne({ tournament: req.params.tournamentId });

  if (!auction) {
    return res.status(404).json({
      success: false,
      error: 'Auction not found'
    });
  }

  const lastAction = auction.activityLog.pop();
  if (!lastAction) {
    return res.status(400).json({
      success: false,
      error: 'No action to undo'
    });
  }

  // Handle undo based on action type
  if (lastAction.action === 'sold') {
    const { player: playerId, team: teamId, price } = lastAction.details;

    // Reset player
    const player = await Player.findById(playerId);
    player.status = 'available';
    player.soldPrice = null;
    player.team = null;
    await player.save();

    // Refund team
    const team = await Team.findById(teamId);
    team.budget.spent -= price;
    team.squad = team.squad.filter(
      s => s.player.toString() !== playerId.toString()
    );
    await team.save();

    // Update auction stats
    auction.stats.soldPlayers -= 1;
    auction.stats.totalSpent -= price;

    // Reset player in auction
    const playerEntry = auction.players.find(
      p => p.player.toString() === playerId.toString()
    );
    if (playerEntry) {
      playerEntry.status = 'pending';
      playerEntry.soldPrice = null;
      playerEntry.soldTo = null;
      playerEntry.currentBid = null;
      playerEntry.currentBidder = null;
      playerEntry.bidHistory = [];
    }

    // Update team purse
    const pursesIndex = auction.teamPurses.findIndex(
      tp => tp.team.toString() === teamId.toString()
    );
    if (pursesIndex !== -1) {
      auction.teamPurses[pursesIndex].spent -= price;
      auction.teamPurses[pursesIndex].remaining += price;
      auction.teamPurses[pursesIndex].playersCount -= 1;
    }
  } else if (lastAction.action === 'unsold') {
    const { player: playerId } = lastAction.details;

    // Reset player
    const player = await Player.findById(playerId);
    player.status = 'available';
    await player.save();

    // Update auction stats
    auction.stats.unsoldPlayers -= 1;

    // Reset player in auction
    const playerEntry = auction.players.find(
      p => p.player.toString() === playerId.toString()
    );
    if (playerEntry) {
      playerEntry.status = 'pending';
    }
  }

  await auction.save();

  // Emit socket event
  const io = req.app.get('io');
  io.to(`auction:${req.params.tournamentId}`).emit('auction:undo', {
    action: lastAction.action,
    stats: auction.stats
  });

  res.json({
    success: true,
    message: `Undid last ${lastAction.action} action`
  });
});
