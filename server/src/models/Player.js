const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Player name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  photo: {
    type: String // Cloudinary URL
  },
  tournament: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tournament',
    required: true,
    index: false
  },
  team: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team'
  },
  
  // Player Info
  dateOfBirth: Date,
  age: Number,
  battingStyle: {
    type: String,
    enum: ['right_hand', 'left_hand'],
    default: 'right_hand'
  },
  bowlingStyle: {
    type: String,
    enum: ['right_arm_fast', 'right_arm_medium', 'right_arm_offbreak', 'right_arm_legbreak',
           'left_arm_fast', 'left_arm_medium', 'left_arm_orthodox', 'left_arm_chinaman', 'none'],
    default: 'none'
  },
  
  // Player Role
  role: {
    type: String,
    enum: ['BAT', 'BOWL', 'AR', 'WK'],
    required: [true, 'Player role is required']
  },
  
  // Location (where the player is from)
  location: {
    type: String,
    trim: true,
    maxlength: [100, 'Location cannot exceed 100 characters']
  },
  
  // Auction related
  basePrice: {
    type: Number,
    required: [true, 'Base price is required']
  },
  soldPrice: {
    type: Number
  },
  status: {
    type: String,
    enum: ['available', 'sold', 'unsold', 'reserve'],
    default: 'available'
  },
  auctionOrder: {
    type: Number // Order in which player appears in auction
  },
  
  // Contact (optional)
  phone: String,
  email: String,
  
  // Tournament Statistics
  stats: {
    matches: { type: Number, default: 0 },
    innings: { type: Number, default: 0 },
    notOuts: { type: Number, default: 0 },
    
    // Batting
    runs: { type: Number, default: 0 },
    ballsFaced: { type: Number, default: 0 },
    fours: { type: Number, default: 0 },
    sixes: { type: Number, default: 0 },
    highestScore: { type: Number, default: 0 },
    isHighestNotOut: { type: Boolean, default: false },
    fifties: { type: Number, default: 0 },
    hundreds: { type: Number, default: 0 },
    ducks: { type: Number, default: 0 },
    
    // Bowling
    oversBowled: { type: Number, default: 0 },
    ballsBowled: { type: Number, default: 0 },
    runsConceded: { type: Number, default: 0 },
    wickets: { type: Number, default: 0 },
    maidens: { type: Number, default: 0 },
    bestBowlingWickets: { type: Number, default: 0 },
    bestBowlingRuns: { type: Number, default: 0 },
    fourWickets: { type: Number, default: 0 },
    fiveWickets: { type: Number, default: 0 },
    wides: { type: Number, default: 0 },
    noBalls: { type: Number, default: 0 },
    
    // Fielding
    catches: { type: Number, default: 0 },
    stumpings: { type: Number, default: 0 },
    runOuts: { type: Number, default: 0 },
    
    // Calculated
    battingAverage: { type: Number, default: 0 },
    strikeRate: { type: Number, default: 0 },
    bowlingAverage: { type: Number, default: 0 },
    economyRate: { type: Number, default: 0 },
    bowlingStrikeRate: { type: Number, default: 0 },
    
    // MOM Awards
    manOfTheMatch: { type: Number, default: 0 },
    mvpPoints: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

// Indexes
playerSchema.index({ tournament: 1, status: 1 });
playerSchema.index({ tournament: 1, team: 1 });
playerSchema.index({ tournament: 1, location: 1 });
playerSchema.index({ tournament: 1, role: 1 });
playerSchema.index({ 'stats.runs': -1 });
playerSchema.index({ 'stats.wickets': -1 });

// Calculate derived stats
playerSchema.methods.calculateStats = function() {
  // Batting average
  const dismissals = this.stats.innings - this.stats.notOuts;
  this.stats.battingAverage = dismissals > 0 
    ? parseFloat((this.stats.runs / dismissals).toFixed(2)) 
    : this.stats.runs;
  
  // Strike rate
  this.stats.strikeRate = this.stats.ballsFaced > 0 
    ? parseFloat(((this.stats.runs / this.stats.ballsFaced) * 100).toFixed(2)) 
    : 0;
  
  // Bowling average
  this.stats.bowlingAverage = this.stats.wickets > 0 
    ? parseFloat((this.stats.runsConceded / this.stats.wickets).toFixed(2)) 
    : 0;
  
  // Economy rate
  const overs = this.stats.oversBowled + (this.stats.ballsBowled % 6) / 6;
  this.stats.economyRate = overs > 0 
    ? parseFloat((this.stats.runsConceded / overs).toFixed(2)) 
    : 0;
  
  // Bowling strike rate
  this.stats.bowlingStrikeRate = this.stats.wickets > 0 
    ? parseFloat((this.stats.ballsBowled / this.stats.wickets).toFixed(2)) 
    : 0;
  
  return this.stats;
};

// Update stats after an innings
playerSchema.methods.updateBattingInnings = async function(inningsData) {
  this.stats.innings += 1;
  this.stats.runs += inningsData.runs || 0;
  this.stats.ballsFaced += inningsData.balls || 0;
  this.stats.fours += inningsData.fours || 0;
  this.stats.sixes += inningsData.sixes || 0;
  
  if (!inningsData.isOut) {
    this.stats.notOuts += 1;
  }
  
  if (inningsData.runs > this.stats.highestScore) {
    this.stats.highestScore = inningsData.runs;
    this.stats.isHighestNotOut = !inningsData.isOut;
  }
  
  if (inningsData.runs >= 100) this.stats.hundreds += 1;
  else if (inningsData.runs >= 50) this.stats.fifties += 1;
  
  if (inningsData.runs === 0 && inningsData.isOut) {
    this.stats.ducks += 1;
  }
  
  this.calculateStats();
  await this.save();
};

playerSchema.methods.updateBowlingInnings = async function(inningsData) {
  const newBalls = inningsData.balls || 0;
  const totalBalls = this.stats.ballsBowled + newBalls;
  
  this.stats.oversBowled = Math.floor(totalBalls / 6);
  this.stats.ballsBowled = totalBalls;
  this.stats.runsConceded += inningsData.runs || 0;
  this.stats.wickets += inningsData.wickets || 0;
  this.stats.maidens += inningsData.maidens || 0;
  this.stats.wides += inningsData.wides || 0;
  this.stats.noBalls += inningsData.noBalls || 0;
  
  // Update best bowling
  if (inningsData.wickets > this.stats.bestBowlingWickets ||
      (inningsData.wickets === this.stats.bestBowlingWickets && 
       inningsData.runs < this.stats.bestBowlingRuns)) {
    this.stats.bestBowlingWickets = inningsData.wickets;
    this.stats.bestBowlingRuns = inningsData.runs;
  }
  
  if (inningsData.wickets >= 5) this.stats.fiveWickets += 1;
  else if (inningsData.wickets >= 4) this.stats.fourWickets += 1;
  
  this.calculateStats();
  await this.save();
};

playerSchema.methods.updateFieldingStats = async function(data) {
  this.stats.catches += data.catches || 0;
  this.stats.stumpings += data.stumpings || 0;
  this.stats.runOuts += data.runOuts || 0;
  await this.save();
};

module.exports = mongoose.model('Player', playerSchema);
