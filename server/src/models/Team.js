const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Team name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  shortName: {
    type: String,
    required: [true, 'Short name is required'],
    trim: true,
    maxlength: [5, 'Short name cannot exceed 5 characters'],
    uppercase: true
  },
  logo: {
    type: String // Cloudinary URL
  },
  primaryColor: {
    type: String,
    default: '#1e40af'
  },
  secondaryColor: {
    type: String,
    default: '#ffffff'
  },
  tournament: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tournament',
    required: true
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  captain: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Player'
  },
  viceCaptain: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Player'
  },
  
  // Budget tracking
  budget: {
    total: {
      type: Number,
      required: true
    },
    spent: {
      type: Number,
      default: 0
    },
    remaining: {
      type: Number
    }
  },
  
  // Squad
  squad: [{
    player: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Player'
    },
    purchasePrice: Number,
    auctionRound: Number,
    purchasedAt: Date
  }],
  
  // Points Table Stats
  stats: {
    played: { type: Number, default: 0 },
    won: { type: Number, default: 0 },
    lost: { type: Number, default: 0 },
    tied: { type: Number, default: 0 },
    noResult: { type: Number, default: 0 },
    points: { type: Number, default: 0 },
    netRunRate: { type: Number, default: 0 },
    runsScored: { type: Number, default: 0 },
    runsConceded: { type: Number, default: 0 },
    oversPlayed: { type: Number, default: 0 },
    oversBowled: { type: Number, default: 0 }
  },
  
  // Team status
  isLocked: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Compound index for unique team in tournament
teamSchema.index({ name: 1, tournament: 1 }, { unique: true });
teamSchema.index({ shortName: 1, tournament: 1 }, { unique: true });
teamSchema.index({ owner: 1 });

// Calculate remaining budget before save
teamSchema.pre('save', function(next) {
  this.budget.remaining = this.budget.total - this.budget.spent;
  next();
});

// Virtual for squad size
teamSchema.virtual('squadSize').get(function() {
  return this.squad.length;
});

// Method to add player to squad
teamSchema.methods.addPlayer = async function(playerId, price, round) {
  // Check if player already in squad
  const exists = this.squad.find(p => p.player.toString() === playerId.toString());
  if (exists) {
    throw new Error('Player already in squad');
  }
  
  // Check budget
  if (price > this.budget.remaining) {
    throw new Error('Insufficient budget');
  }
  
  this.squad.push({
    player: playerId,
    purchasePrice: price,
    auctionRound: round,
    purchasedAt: new Date()
  });
  
  this.budget.spent += price;
  await this.save();
  return this;
};

// Method to calculate NRR
teamSchema.methods.calculateNRR = function() {
  if (this.stats.oversPlayed === 0 || this.stats.oversBowled === 0) {
    return 0;
  }
  
  const runRate = this.stats.runsScored / this.stats.oversPlayed;
  const concededRate = this.stats.runsConceded / this.stats.oversBowled;
  this.stats.netRunRate = parseFloat((runRate - concededRate).toFixed(3));
  return this.stats.netRunRate;
};

// Method to update points table
teamSchema.methods.updateStats = async function(matchResult) {
  this.stats.played += 1;
  
  switch(matchResult.result) {
    case 'win':
      this.stats.won += 1;
      this.stats.points += matchResult.pointsAwarded || 2;
      break;
    case 'loss':
      this.stats.lost += 1;
      break;
    case 'tie':
      this.stats.tied += 1;
      this.stats.points += 1;
      break;
    case 'no_result':
      this.stats.noResult += 1;
      this.stats.points += 1;
      break;
  }
  
  this.stats.runsScored += matchResult.runsScored || 0;
  this.stats.runsConceded += matchResult.runsConceded || 0;
  this.stats.oversPlayed += matchResult.oversPlayed || 0;
  this.stats.oversBowled += matchResult.oversBowled || 0;
  
  this.calculateNRR();
  await this.save();
};

module.exports = mongoose.model('Team', teamSchema);
