const mongoose = require('mongoose');

// Bid entry schema
const bidSchema = new mongoose.Schema({
  team: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  bidder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  isWinningBid: {
    type: Boolean,
    default: false
  }
});

// Player auction entry
const playerAuctionSchema = new mongoose.Schema({
  player: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Player',
    required: true
  },
  basePrice: {
    type: Number,
    required: true
  },
  currentBid: {
    type: Number
  },
  currentBidder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team'
  },
  soldPrice: {
    type: Number
  },
  soldTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team'
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'sold', 'unsold', 'skipped'],
    default: 'pending'
  },
  bidHistory: [bidSchema],
  startTime: Date,
  endTime: Date,
  round: {
    type: Number,
    default: 1
  },
  order: Number
});

const auctionSchema = new mongoose.Schema({
  tournament: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tournament',
    required: true,
    unique: true
  },
  
  // Auction Configuration
  config: {
    bidIncrements: [{
      upTo: { type: Number },
      increment: { type: Number }
    }],
    timerDuration: {
      type: Number,
      default: 30 // seconds
    },
    autoProgressEnabled: {
      type: Boolean,
      default: false
    }
  },
  
  // Status
  status: {
    type: String,
    enum: ['not_started', 'live', 'paused', 'completed'],
    default: 'not_started'
  },
  currentRound: {
    type: Number,
    default: 1
  },
  
  // Current auction state
  currentPlayer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Player'
  },
  currentPlayerEntry: playerAuctionSchema,
  
  // Timer state
  timer: {
    isActive: { type: Boolean, default: false },
    startedAt: Date,
    duration: Number,
    remainingSeconds: Number
  },
  
  // All players in auction
  players: [playerAuctionSchema],
  
  // Statistics
  stats: {
    totalPlayers: { type: Number, default: 0 },
    soldPlayers: { type: Number, default: 0 },
    unsoldPlayers: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    highestBid: {
      amount: Number,
      player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
      team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' }
    }
  },
  
  // Team purse tracking during auction
  teamPurses: [{
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
    remaining: Number,
    spent: Number,
    playersCount: Number,
    canBid: Boolean
  }],
  
  // Timestamps
  startedAt: Date,
  endedAt: Date,
  pausedAt: Date,
  
  // Auctioneer
  auctioneer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  
  // Logs
  activityLog: [{
    action: String,
    details: mongoose.Schema.Types.Mixed,
    timestamp: { type: Date, default: Date.now },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  }]
}, {
  timestamps: true
});

// Indexes
auctionSchema.index({ status: 1 });

// Get next bid increment
auctionSchema.methods.getNextBidAmount = function(currentAmount) {
  const increments = this.config.bidIncrements;
  
  // Default increments if not configured
  const defaultIncrements = [
    { upTo: 1000000, increment: 100000 },
    { upTo: 5000000, increment: 200000 },
    { upTo: 10000000, increment: 500000 },
    { upTo: Infinity, increment: 1000000 }
  ];
  
  const incConfig = increments.length > 0 ? increments : defaultIncrements;
  
  for (const inc of incConfig) {
    if (currentAmount < inc.upTo) {
      return currentAmount + inc.increment;
    }
  }
  
  return currentAmount + 1000000; // Default fallback
};

// Get automatic bid amount with cricket-specific increment logic
// 1-10 lakh: +1 lakh | 11-30 lakh: +2 lakh | 30+ lakh: +5 lakh
auctionSchema.methods.getAutomaticBidAmount = function(currentAmount) {
  // Convert to lakhs for easier calculation
  const amountInLakhs = currentAmount / 100000;
  
  let nextAmount;
  
  if (amountInLakhs <= 10) {
    // 1-10 lakh range: increment by 1 lakh
    nextAmount = currentAmount + 100000;
  } else if (amountInLakhs <= 30) {
    // 11-30 lakh range: increment by 2 lakh
    nextAmount = currentAmount + 200000;
  } else {
    // 30+ lakh range: increment by 5 lakh
    nextAmount = currentAmount + 500000;
  }
  
  return nextAmount;
};

// Check if team can bid
auctionSchema.methods.canTeamBid = function(teamId, bidAmount) {
  const teamPurse = this.teamPurses.find(
    tp => tp.team.toString() === teamId.toString()
  );
  
  if (!teamPurse) return { canBid: false, reason: 'Team not found' };
  if (!teamPurse.canBid) return { canBid: false, reason: 'Team cannot bid' };
  if (teamPurse.remaining < bidAmount) {
    return { canBid: false, reason: 'Insufficient budget' };
  }
  
  return { canBid: true };
};

// Add bid to current player
auctionSchema.methods.addBid = function(teamId, amount, bidderId) {
  if (!this.currentPlayerEntry) {
    throw new Error('No active player in auction');
  }
  
  const bid = {
    team: teamId,
    amount: amount,
    bidder: bidderId,
    timestamp: new Date()
  };
  
  this.currentPlayerEntry.bidHistory.push(bid);
  this.currentPlayerEntry.currentBid = amount;
  this.currentPlayerEntry.currentBidder = teamId;
  
  // Reset timer
  this.timer.startedAt = new Date();
  this.timer.remainingSeconds = this.config.timerDuration;
  
  return bid;
};

// Sell current player
auctionSchema.methods.sellCurrentPlayer = async function() {
  if (!this.currentPlayerEntry || !this.currentPlayerEntry.currentBidder) {
    throw new Error('No winning bid for current player');
  }
  
  const entry = this.currentPlayerEntry;
  entry.status = 'sold';
  entry.soldPrice = entry.currentBid;
  entry.soldTo = entry.currentBidder;
  entry.endTime = new Date();
  
  // Mark winning bid
  const lastBid = entry.bidHistory[entry.bidHistory.length - 1];
  if (lastBid) lastBid.isWinningBid = true;
  
  // Update stats
  this.stats.soldPlayers += 1;
  this.stats.totalSpent += entry.soldPrice;
  
  if (!this.stats.highestBid || entry.soldPrice > this.stats.highestBid.amount) {
    this.stats.highestBid = {
      amount: entry.soldPrice,
      player: entry.player,
      team: entry.soldTo
    };
  }
  
  // Update player entry in main array
  const playerIndex = this.players.findIndex(
    p => p.player.toString() === entry.player.toString()
  );
  if (playerIndex !== -1) {
    this.players[playerIndex] = entry;
  }
  
  // Update team purse
  const teamPurseIndex = this.teamPurses.findIndex(
    tp => tp.team.toString() === entry.soldTo.toString()
  );
  if (teamPurseIndex !== -1) {
    this.teamPurses[teamPurseIndex].spent += entry.soldPrice;
    this.teamPurses[teamPurseIndex].remaining -= entry.soldPrice;
    this.teamPurses[teamPurseIndex].playersCount += 1;
  }
  
  // Clear current player
  this.currentPlayer = null;
  this.currentPlayerEntry = null;
  this.timer.isActive = false;
  
  return entry;
};

// Mark current player unsold
auctionSchema.methods.markUnsold = function() {
  if (!this.currentPlayerEntry) {
    throw new Error('No active player');
  }
  
  const entry = this.currentPlayerEntry;
  entry.status = 'unsold';
  entry.endTime = new Date();
  
  // Update stats
  this.stats.unsoldPlayers += 1;
  
  // Update player entry in main array
  const playerIndex = this.players.findIndex(
    p => p.player.toString() === entry.player.toString()
  );
  if (playerIndex !== -1) {
    this.players[playerIndex] = entry;
  }
  
  // Clear current player
  this.currentPlayer = null;
  this.currentPlayerEntry = null;
  this.timer.isActive = false;
  
  return entry;
};

// Get next player for auction
auctionSchema.methods.getNextPlayer = function() {
  const pendingPlayer = this.players.find(
    p => p.status === 'pending' && p.round === this.currentRound
  );
  
  if (!pendingPlayer) {
    // Check for unsold players in next round
    const unsoldForNextRound = this.players.filter(p => p.status === 'unsold');
    if (unsoldForNextRound.length > 0 && this.currentRound === 1) {
      this.currentRound = 2;
      unsoldForNextRound.forEach(p => {
        p.status = 'pending';
        p.round = 2;
        p.basePrice = Math.floor(p.basePrice * 0.8); // Reduce base price
      });
      return this.players.find(p => p.status === 'pending' && p.round === 2);
    }
    return null;
  }
  
  return pendingPlayer;
};

module.exports = mongoose.model('Auction', auctionSchema);
