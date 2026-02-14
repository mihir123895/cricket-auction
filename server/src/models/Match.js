const mongoose = require('mongoose');

// Ball-by-ball schema
const ballSchema = new mongoose.Schema({
  over: Number,
  ball: Number,
  batsman: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
  nonStriker: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
  bowler: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
  runs: { type: Number, default: 0 },
  extras: {
    type: { type: String, enum: ['none', 'wide', 'noball', 'bye', 'legbye', 'penalty'] },
    runs: { type: Number, default: 0 }
  },
  isWicket: { type: Boolean, default: false },
  wicket: {
    type: { type: String, enum: ['bowled', 'caught', 'lbw', 'stumped', 'run_out', 'hit_wicket', 'retired', 'obstructing'] },
    playerOut: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
    fielder: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
    assistedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' }
  },
  isFour: { type: Boolean, default: false },
  isSix: { type: Boolean, default: false },
  timestamp: { type: Date, default: Date.now },
  commentary: String
}, { _id: true });

// Batting scorecard entry
const battingEntrySchema = new mongoose.Schema({
  player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true },
  runs: { type: Number, default: 0 },
  balls: { type: Number, default: 0 },
  fours: { type: Number, default: 0 },
  sixes: { type: Number, default: 0 },
  strikeRate: { type: Number, default: 0 },
  dismissal: {
    type: { type: String },
    bowler: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
    fielder: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
    description: String
  },
  isOut: { type: Boolean, default: false },
  isOnStrike: { type: Boolean, default: false },
  isBatting: { type: Boolean, default: false },
  battingOrder: Number
});

// Bowling scorecard entry
const bowlingEntrySchema = new mongoose.Schema({
  player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', required: true },
  overs: { type: Number, default: 0 },
  balls: { type: Number, default: 0 },
  maidens: { type: Number, default: 0 },
  runs: { type: Number, default: 0 },
  wickets: { type: Number, default: 0 },
  economy: { type: Number, default: 0 },
  wides: { type: Number, default: 0 },
  noBalls: { type: Number, default: 0 },
  dotBalls: { type: Number, default: 0 },
  isBowling: { type: Boolean, default: false }
});

// Fall of wicket
const fowSchema = new mongoose.Schema({
  wicketNumber: Number,
  runs: Number,
  overs: String,
  player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' }
});

// Innings schema
const inningsSchema = new mongoose.Schema({
  battingTeam: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
  bowlingTeam: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
  
  // Score summary
  totalRuns: { type: Number, default: 0 },
  totalWickets: { type: Number, default: 0 },
  totalOvers: { type: Number, default: 0 },
  totalBalls: { type: Number, default: 0 },
  extras: {
    total: { type: Number, default: 0 },
    wides: { type: Number, default: 0 },
    noBalls: { type: Number, default: 0 },
    byes: { type: Number, default: 0 },
    legByes: { type: Number, default: 0 },
    penalty: { type: Number, default: 0 }
  },
  runRate: { type: Number, default: 0 },
  
  // Scorecards
  batting: [battingEntrySchema],
  bowling: [bowlingEntrySchema],
  fallOfWickets: [fowSchema],
  
  // Ball-by-ball
  balls: [ballSchema],
  
  // Current state
  currentOver: { type: Number, default: 0 },
  currentBall: { type: Number, default: 0 },
  currentBatsmen: {
    striker: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
    nonStriker: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' }
  },
  currentBowler: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
  lastBowler: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
  bestBatsmanOverride: { type: mongoose.Schema.Types.ObjectId, ref: 'Player', default: null },
  
  // Status
  isComplete: { type: Boolean, default: false },
  isDeclared: { type: Boolean, default: false }
});

const matchSchema = new mongoose.Schema({
  tournament: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tournament',
    required: true
  },
  matchNumber: {
    type: Number,
    required: true
  },
  team1: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: true
  },
  team2: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: true
  },
  
  // Match Configuration
  venue: {
    name: String,
    city: String
  },
  scheduledDate: {
    type: Date,
    required: true
  },
  startTime: Date,
  endTime: Date,
  overs: {
    type: Number,
    required: true
  },
  maxOversPerBowler: Number,
  
  // Toss
  toss: {
    winner: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
    decision: { type: String, enum: ['bat', 'bowl'] },
    conductedAt: Date
  },
  
  // Match Status
  status: {
    type: String,
    enum: ['scheduled', 'toss', 'live', 'innings_break', 'completed', 'abandoned', 'no_result'],
    default: 'scheduled'
  },
  currentInnings: {
    type: Number,
    enum: [1, 2],
    default: 1
  },
  
  // Innings
  innings1: inningsSchema,
  innings2: inningsSchema,
  
  // Super Over (optional)
  superOver: {
    enabled: { type: Boolean, default: false },
    team1: inningsSchema,
    team2: inningsSchema
  },
  
  // Result
  result: {
    winner: { type: mongoose.Schema.Types.ObjectId, ref: 'Team' },
    winType: { type: String, enum: ['runs', 'wickets', 'super_over', 'tie', 'no_result', 'abandoned'] },
    winMargin: Number,
    description: String,
    isOverridden: { type: Boolean, default: false }
  },
  
  // Second innings target
  target: {
    runs: Number,
    requiredRunRate: Number
  },
  
  // Man of the Match
  manOfTheMatch: {
    player: { type: mongoose.Schema.Types.ObjectId, ref: 'Player' },
    reason: String,
    isAutoCalculated: { type: Boolean, default: true }
  },
  
  // Playing XI
  playingXI: {
    team1: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Player' }],
    team2: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Player' }]
  },
  
  // Match Officials
  officials: {
    umpire1: String,
    umpire2: String,
    thirdUmpire: String,
    referee: String
  },
  
  // Metadata
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  scorers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, {
  timestamps: true
});

// Indexes
matchSchema.index({ tournament: 1, matchNumber: 1 }, { unique: true, sparse: true });
matchSchema.index({ tournament: 1, status: 1 });
matchSchema.index({ scheduledDate: 1 });
matchSchema.index({ team1: 1, team2: 1 });

// Virtual for current score display
matchSchema.virtual('scoreDisplay').get(function() {
  const innings = this.currentInnings === 1 ? this.innings1 : this.innings2;
  if (!innings) return 'Yet to start';
  return `${innings.totalRuns}/${innings.totalWickets} (${innings.totalOvers}.${innings.totalBalls % 6})`;
});

// Method to calculate required run rate
matchSchema.methods.calculateRequiredRunRate = function() {
  if (!this.innings2 || !this.target.runs) return null;
  
  const runsNeeded = this.target.runs - this.innings2.totalRuns;
  const totalBallsRemaining = (this.overs * 6) - (this.innings2.totalOvers * 6 + this.innings2.totalBalls);
  const oversRemaining = totalBallsRemaining / 6;
  
  if (oversRemaining <= 0) return null;
  return parseFloat((runsNeeded / oversRemaining).toFixed(2));
};

// Method to check match completion
matchSchema.methods.checkMatchCompletion = function() {
  // First innings complete check
  if (this.currentInnings === 1 && this.innings1) {
    if (this.innings1.totalWickets >= 10 || 
        this.innings1.totalOvers >= this.overs) {
      return 'innings_break';
    }
  }
  
  // Second innings / match complete check
  if (this.currentInnings === 2 && this.innings2) {
    // Target achieved
    if (this.innings2.totalRuns >= this.target.runs) {
      return 'completed';
    }
    // All out or overs complete
    if (this.innings2.totalWickets >= 10 || 
        this.innings2.totalOvers >= this.overs) {
      return 'completed';
    }
  }
  
  return 'live';
};

// Method to determine result
matchSchema.methods.determineResult = function() {
  if (!this.innings1 || !this.innings2) return null;
  
  const team1Score = this.innings1.totalRuns;
  const team2Score = this.innings2.totalRuns;
  const team1Batting = this.toss.winner.equals(this.team1) 
    ? (this.toss.decision === 'bat' ? this.team1 : this.team2)
    : (this.toss.decision === 'bat' ? this.team2 : this.team1);
  
  if (team1Score > team2Score) {
    const margin = team1Score - team2Score;
    return {
      winner: this.innings1.battingTeam,
      winType: 'runs',
      winMargin: margin,
      description: `${margin} runs`
    };
  } else if (team2Score > team1Score) {
    const wicketsRemaining = 10 - this.innings2.totalWickets;
    return {
      winner: this.innings2.battingTeam,
      winType: 'wickets',
      winMargin: wicketsRemaining,
      description: `${wicketsRemaining} wickets`
    };
  } else {
    return {
      winType: 'tie',
      description: 'Match Tied'
    };
  }
};

module.exports = mongoose.model('Match', matchSchema);
