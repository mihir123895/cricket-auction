const mongoose = require('mongoose');

const tournamentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Tournament name is required'],
    trim: true,
    maxlength: [200, 'Name cannot exceed 200 characters']
  },
  slug: {
    type: String,
    trim: true,
    maxlength: [200, 'Slug cannot exceed 200 characters'],
    lowercase: true,
    index: true
  },
  shortName: {
    type: String,
    trim: true,
    maxlength: [20, 'Short name cannot exceed 20 characters']
  },
  description: {
    type: String,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  banner: {
    type: String // Cloudinary URL
  },
  season: {
    type: String,
    required: true
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  endDate: {
    type: Date
  },
  venue: {
    name: String,
    city: String,
    address: String
  },
  status: {
    type: String,
    enum: ['setup', 'auction_live', 'matches_live', 'completed', 'cancelled'],
    default: 'setup'
  },
  
  // Tournament Configuration
  config: {
    numberOfTeams: {
      type: Number,
      required: true,
      min: [2, 'Minimum 2 teams required'],
      max: [16, 'Maximum 16 teams allowed']
    },
    budgetPerTeam: {
      type: Number,
      required: true,
      default: 10000000 // 1 Crore default
    },
    minPlayersPerTeam: {
      type: Number,
      default: 11
    },
    maxPlayersPerTeam: {
      type: Number,
      default: 18
    },
    matchFormat: {
      type: String,
      enum: ['T10', 'T20', 'ODI', 'custom'],
      default: 'T20'
    },
    oversPerInnings: {
      type: Number,
      default: 20
    },
    maxOversPerBowler: {
      type: Number,
      default: 4
    },
    powerplayOvers: {
      type: Number,
      default: 6
    }
  },
  
  // Points System
  pointsSystem: {
    win: { type: Number, default: 2 },
    loss: { type: Number, default: 0 },
    tie: { type: Number, default: 1 },
    noResult: { type: Number, default: 1 },
    bonusPoint: { type: Number, default: 0 }
  },
  
  // Auction Configuration
  auctionConfig: {
    basePriceCategories: {
      A: { type: Number, default: 2000000 },
      B: { type: Number, default: 1000000 },
      C: { type: Number, default: 500000 }
    },
    bidIncrements: [{
      upTo: Number,
      increment: Number
    }],
    acceleratedBidding: {
      type: Boolean,
      default: false
    }
  },
  
  // Stage locks
  locks: {
    teamsLocked: { type: Boolean, default: false },
    playersLocked: { type: Boolean, default: false },
    auctionLocked: { type: Boolean, default: false },
    matchesLocked: { type: Boolean, default: false }
  },
  
  // References
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  organizers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  teams: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team'
  }],
  
  // Awards
  awards: {
    orangeCap: {
      player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
      runs: Number
    },
    purpleCap: {
      player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
      wickets: Number
    },
    mvp: {
      player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
      points: Number
    },
    bestEconomy: {
      player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
      economy: Number
    }
  },
  
  // Statistics cache
  statsCache: {
    totalMatches: { type: Number, default: 0 },
    completedMatches: { type: Number, default: 0 },
    totalRuns: { type: Number, default: 0 },
    totalWickets: { type: Number, default: 0 },
    highestScore: {
      runs: Number,
      player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
      match: { type: mongoose.Schema.Types.ObjectId, ref: 'Match' }
    },
    bestBowling: {
      wickets: Number,
      runs: Number,
      player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
      match: { type: mongoose.Schema.Types.ObjectId, ref: 'Match' }
    }
  }
}, {
  timestamps: true
});

// Indexes
tournamentSchema.index({ status: 1 });
tournamentSchema.index({ startDate: 1 });
tournamentSchema.index({ createdBy: 1 });
// Ensure unique slug per creator when slug exists (avoid null/undefined collisions)
tournamentSchema.index(
  { createdBy: 1, slug: 1 },
  { unique: true, partialFilterExpression: { slug: { $type: 'string' } } }
);

// Virtual for checking if auction can start
tournamentSchema.virtual('canStartAuction').get(function() {
  return this.status === 'setup' && 
         this.teams.length >= 2 && 
         !this.locks.auctionLocked;
});

// Method to update tournament status
tournamentSchema.methods.updateStatus = async function(newStatus) {
  const validTransitions = {
    'setup': ['auction_live', 'cancelled'],
    'auction_live': ['matches_live', 'setup', 'cancelled'],
    'matches_live': ['completed', 'cancelled'],
    'completed': [],
    'cancelled': ['setup']
  };
  
  if (validTransitions[this.status].includes(newStatus)) {
    this.status = newStatus;
    await this.save();
    return true;
  }
  return false;
};

module.exports = mongoose.model('Tournament', tournamentSchema);
