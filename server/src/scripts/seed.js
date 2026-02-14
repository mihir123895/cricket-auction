require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Tournament = require('../models/Tournament');
const Team = require('../models/Team');
const Player = require('../models/Player');
const Auction = require('../models/Auction');
const Match = require('../models/Match');

// Dummy photo URLs from Cloudinary (placeholder images)
const dummyPhotos = [
  'https://res.cloudinary.com/demo/image/fetch/w_100,h_100,c_thumb,g_face/https://upload.wikimedia.org/wikipedia/commons/thumb/2/2c/Anil_Kumble.jpg/220px-Anil_Kumble.jpg',
  'https://res.cloudinary.com/demo/image/fetch/w_100,h_100,c_thumb,g_face/https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/Sachin_Tendulkar_2012_ICC_T20WC.jpg/220px-Sachin_Tendulkar_2012_ICC_T20WC.jpg',
  'https://res.cloudinary.com/demo/image/fetch/w_100,h_100,c_thumb,g_face/https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/MS_Dhoni_at_the_Hindustan_Times_Leadership_Summit_2014.jpg/220px-MS_Dhoni_at_the_Hindustan_Times_Leadership_Summit_2014.jpg',
  'https://res.cloudinary.com/demo/image/fetch/w_100,h_100,c_thumb,g_face/https://upload.wikimedia.org/wikipedia/commons/thumb/d/d5/Virat_Kohli_2019.jpg/220px-Virat_Kohli_2019.jpg',
  'https://res.cloudinary.com/demo/image/fetch/w_100,h_100,c_thumb,g_face/https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/Rohit_Sharma%2C_Mumbai_Indians_2012.jpg/220px-Rohit_Sharma%2C_Mumbai_Indians_2012.jpg',
];

const playerNames = [
  { name: 'Virat Kohli', role: 'BAT', location: 'Delhi', batting: 'right_hand', bowling: 'none' },
  { name: 'Rohit Sharma', role: 'BAT', location: 'Mumbai', batting: 'right_hand', bowling: 'right_arm_offbreak' },
  { name: 'MS Dhoni', role: 'WK', location: 'Ranchi', batting: 'right_hand', bowling: 'none' },
  { name: 'Jasprit Bumrah', role: 'BOWL', location: 'Mumbai', batting: 'right_hand', bowling: 'right_arm_fast' },
  { name: 'Yuzvendra Chahal', role: 'BOWL', location: 'Jaipur', batting: 'right_hand', bowling: 'right_arm_legbreak' },
  { name: 'Hardik Pandya', role: 'AR', location: 'Baroda', batting: 'right_hand', bowling: 'right_arm_fast' },
  { name: 'Ravindra Jadeja', role: 'AR', location: 'Surat', batting: 'left_hand', bowling: 'left_arm_orthodox' },
  { name: 'KL Rahul', role: 'BAT', location: 'Bangalore', batting: 'right_hand', bowling: 'none' },
  { name: 'Shreyas Iyer', role: 'BAT', location: 'Mumbai', batting: 'right_hand', bowling: 'right_arm_offbreak' },
  { name: 'Rishabh Pant', role: 'WK', location: 'Delhi', batting: 'left_hand', bowling: 'left_arm_orthodox' },
  { name: 'Suryakumar Yadav', role: 'BAT', location: 'Mumbai', batting: 'right_hand', bowling: 'right_arm_offbreak' },
  { name: 'Akshar Patel', role: 'AR', location: 'Anand', batting: 'left_hand', bowling: 'left_arm_orthodox' },
  { name: 'Mohammed Shami', role: 'BOWL', location: 'Amroha', batting: 'right_hand', bowling: 'right_arm_fast' },
  { name: 'Kuldeep Yadav', role: 'BOWL', location: 'Kanpur', batting: 'left_hand', bowling: 'left_arm_chinaman' },
  { name: 'Bhuvneshwar Kumar', role: 'BOWL', location: 'Meerut', batting: 'right_hand', bowling: 'right_arm_medium' },
  { name: 'Deepak Hooda', role: 'AR', location: 'Baroda', batting: 'right_hand', bowling: 'right_arm_offbreak' },
  { name: 'Ishan Kishan', role: 'WK', location: 'Patna', batting: 'left_hand', bowling: 'none' },
  { name: 'Sanju Samson', role: 'WK', location: 'Kochi', batting: 'right_hand', bowling: 'none' },
  { name: 'Shikhar Dhawan', role: 'BAT', location: 'Delhi', batting: 'left_hand', bowling: 'none' },
  { name: 'Mayank Agarwal', role: 'BAT', location: 'Karnataka', batting: 'right_hand', bowling: 'none' },
];

const teamData = [
  { name: 'Mumbai Indians', shortName: 'MI', logo: 'https://res.cloudinary.com/demo/image/fetch/w_100,h_100/https://upload.wikimedia.org/wikipedia/commons/thumb/c/cd/Mumbai_Indians_Logo.svg/220px-Mumbai_Indians_Logo.svg.png', primaryColor: '#004687' },
  { name: 'Chennai Super Kings', shortName: 'CSK', logo: 'https://res.cloudinary.com/demo/image/fetch/w_100,h_100/https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Chennai_Super_Kings.svg/220px-Chennai_Super_Kings.svg.png', primaryColor: '#FFDE00' },
  { name: 'Delhi Capitals', shortName: 'DC', logo: 'https://res.cloudinary.com/demo/image/fetch/w_100,h_100/https://upload.wikimedia.org/wikipedia/commons/thumb/f/f5/Delhi_Capitals_Logo.svg/220px-Delhi_Capitals_Logo.svg.png', primaryColor: '#005DAA' },
  { name: 'Kolkata Knight Riders', shortName: 'KKR', logo: 'https://res.cloudinary.com/demo/image/fetch/w_100,h_100/https://upload.wikimedia.org/wikipedia/commons/thumb/f/f8/Kolkata_Knight_Riders_Logo.svg/220px-Kolkata_Knight_Riders_Logo.svg.png', primaryColor: '#3A225D' },
  { name: 'Rajasthan Royals', shortName: 'RR', logo: 'https://res.cloudinary.com/demo/image/fetch/w_100,h_100/https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Rajasthan_Royals_Logo.svg/220px-Rajasthan_Royals_Logo.svg.png', primaryColor: '#E4405F' },
];

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Tournament.deleteMany({});
    await Team.deleteMany({});
    await Player.deleteMany({});
    await Auction.deleteMany({});
    await Match.deleteMany({});

    console.log('Cleared existing data...\n');

    // ==================== CREATE USERS ====================
    console.log('Creating users...');
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    const users = {};
    const userRoles = [
      { email: 'admin@example.com', name: 'Admin User', role: 'admin' },
      { email: 'auctioneer@example.com', name: 'Auctioneer User', role: 'auctioneer' },
      { email: 'scorer@example.com', name: 'Scorer User', role: 'scorer' },
      { email: 'teamowner@example.com', name: 'Team Owner', role: 'team_owner' },
      { email: 'viewer@example.com', name: 'Viewer User', role: 'viewer' },
    ];

    for (const userData of userRoles) {
      const user = await User.create({
        name: userData.name,
        email: userData.email,
        password: hashedPassword,
        role: userData.role,
        isActive: true
      });
      users[userData.role] = user._id;
      console.log(`  ✓ ${userData.email} (${userData.role})`);
    }

    // ==================== CREATE TOURNAMENT ====================
    console.log('\nCreating tournament...');
    const tournament = await Tournament.create({
      name: 'IPL 2024',
      shortName: 'IPL24',
      season: '2024',
      createdBy: users.admin,
      status: 'setup',
      description: 'Indian Premier League 2024 Season',
      startDate: new Date('2024-03-25'),
      endDate: new Date('2024-06-02'),
      config: {
        numberOfTeams: 5,
        budgetPerTeam: 10000000,
        minPlayersPerTeam: 11,
        maxPlayersPerTeam: 18,
        matchFormat: 'T20',
        oversPerInnings: 20,
        maxOversPerBowler: 4,
        powerplayOvers: 6
      },
      locks: {
        teamsLocked: false,
        playersLocked: false,
        auctionLocked: false,
        matchesLocked: false
      }
    });
    console.log(`  ✓ Tournament: ${tournament.name}`);

    // ==================== CREATE TEAMS ====================
    console.log('\nCreating teams...');
    const teams = [];
    for (const teamInfo of teamData) {
      const team = await Team.create({
        name: teamInfo.name,
        shortName: teamInfo.shortName,
        logo: teamInfo.logo,
        primaryColor: teamInfo.primaryColor,
        tournament: tournament._id,
        owner: users.team_owner,
        budget: {
          total: 10000000, // 1 Cr
          spent: 0,
          remaining: 10000000
        },
        squad: [],
        stats: {
          won: 0,
          lost: 0,
          tied: 0,
          points: 0,
          nrr: 0
        }
      });
      teams.push(team);
      console.log(`  ✓ ${team.name} (${team.shortName})`);
    }

    // ==================== CREATE PLAYERS ====================
    console.log('\nCreating players...');
    const players = [];
    let playerIndex = 0;
    for (const teamIndex of [0, 1, 2, 3, 4]) {
      const team = teams[teamIndex];
      // Add 4 players per team
      for (let i = 0; i < 4; i++) {
        if (playerIndex < playerNames.length) {
          const playerInfo = playerNames[playerIndex];
          const player = await Player.create({
            name: playerInfo.name,
            photo: dummyPhotos[playerIndex % dummyPhotos.length],
            tournament: tournament._id,
            team: team._id,
            role: playerInfo.role,
            location: playerInfo.location,
            battingStyle: playerInfo.batting,
            bowlingStyle: playerInfo.bowling,
            dateOfBirth: new Date('1990-01-15'),
            basePrice: 500000 + (Math.random() * 2000000),
            status: 'sold',
            soldPrice: 1000000 + (Math.random() * 3000000),
            soldTo: team._id,
            stats: {
              matches: Math.floor(Math.random() * 100),
              runs: Math.floor(Math.random() * 3000),
              ballsFaced: Math.floor(Math.random() * 2500),
              notOuts: Math.floor(Math.random() * 15),
              highestScore: Math.floor(Math.random() * 150),
              isHighestNotOut: Math.random() > 0.7,
              strikeRate: (120 + Math.random() * 20).toFixed(2),
              battingAverage: (35 + Math.random() * 25).toFixed(2),
              wickets: Math.floor(Math.random() * 50),
              oversBowled: Math.floor(Math.random() * 200),
              runsConceded: Math.floor(Math.random() * 600),
              bowlingAverage: (25 + Math.random() * 15).toFixed(2),
              economyRate: (7 + Math.random() * 2).toFixed(2),
              bestBowlingWickets: Math.floor(Math.random() * 6),
              bestBowlingRuns: Math.floor(Math.random() * 35)
            }
          });
          players.push(player);
          console.log(`  ✓ ${player.name} - ${team.shortName}`);
          playerIndex++;
        }
      }
    }

    // ==================== UPDATE TEAMS WITH SQUADS ====================
    console.log('\nUpdating teams with squads...');
    for (const team of teams) {
      const teamPlayers = players.filter(p => p.team.toString() === team._id.toString());
      team.squad = teamPlayers.map(p => ({
        player: p._id,
        purchasePrice: p.soldPrice,
        purchasedAt: new Date()
      }));
      team.budget.spent = teamPlayers.reduce((sum, p) => sum + p.soldPrice, 0);
      team.budget.remaining = team.budget.total - team.budget.spent;
      team.stats.won = Math.floor(Math.random() * 10);
      team.stats.lost = Math.floor(Math.random() * 10);
      team.stats.points = team.stats.won * 2;
      await team.save();
      console.log(`  ✓ Updated ${team.shortName} squad`);
    }

    // ==================== CREATE AUCTION ====================
    console.log('\nCreating auction...');
    const auctionPlayers = players.map((p, index) => ({
      player: p._id,
      status: index < players.length - 3 ? 'sold' : 'pending',
      basePrice: p.basePrice,
      soldPrice: p.soldPrice,
      soldTo: p.soldTo,
      round: 1,
      bids: []
    }));

    const auction = await Auction.create({
      tournament: tournament._id,
      auctioneer: users.auctioneer,
      status: 'not_started',
      currentRound: 1,
      players: auctionPlayers,
      teamPurses: teams.map(team => ({
        team: team._id,
        initialPurse: team.budget.total,
        spent: team.budget.spent,
        remaining: team.budget.remaining,
        playersAcquired: team.squad.length
      })),
      stats: {
        totalPlayers: players.length,
        soldPlayers: players.length - 3,
        unsoldPlayers: 3,
        totalSpent: players.reduce((sum, p) => sum + p.soldPrice, 0),
        averagePrice: players.reduce((sum, p) => sum + p.soldPrice, 0) / players.length
      },
      timer: {
        isActive: false,
        duration: 30,
        remainingTime: 0
      }
    });
    console.log(`  ✓ Auction created - Status: ${auction.status}`);

    // ==================== CREATE MATCHES ====================
    console.log('\nCreating matches...');
    const matches = [];
    for (let i = 0; i < 5; i++) {
      const team1Index = Math.floor(Math.random() * 5);
      let team2Index = Math.floor(Math.random() * 5);
      while (team2Index === team1Index) {
        team2Index = Math.floor(Math.random() * 5);
      }

      const team1Players = players.filter(p => p.team.toString() === teams[team1Index]._id.toString()).slice(0, 11);
      const team2Players = players.filter(p => p.team.toString() === teams[team2Index]._id.toString()).slice(0, 11);

      const match = await Match.create({
        tournament: tournament._id,
        team1: teams[team1Index]._id,
        team2: teams[team2Index]._id,
        matchNumber: i + 1,
        status: i === 0 ? 'live' : i === 1 ? 'completed' : 'scheduled',
        venue: { name: 'Arun Jaitley Stadium', city: 'Delhi' },
        scheduledDate: new Date(Date.now() + i * 24 * 60 * 60 * 1000),
        startTime: i === 0 || i === 1 ? new Date(Date.now() - i * 24 * 60 * 60 * 1000) : null,
        overs: 20,
        maxOversPerBowler: 4,
        toss: {
          winner: teams[team1Index]._id,
          decision: 'bat',
          conductedAt: i >= 1 ? new Date(Date.now() - i * 24 * 60 * 60 * 1000) : null
        },
        playingXI: {
          team1: team1Players.map(p => p._id),
          team2: team2Players.map(p => p._id)
        },
        currentInnings: 1,
        innings1: i >= 1 ? {
          battingTeam: teams[team1Index]._id,
          bowlingTeam: teams[team2Index]._id,
          totalRuns: Math.floor(Math.random() * 200),
          totalWickets: Math.floor(Math.random() * 8),
          totalOvers: i === 1 ? 20 : 0,
          totalBalls: i === 1 ? 0 : 0,
          extras: { total: 10, wides: 5, noBalls: 2, byes: 2, legByes: 1, penalty: 0 },
          batting: [],
          bowling: [],
          fallOfWickets: [],
          balls: [],
          isComplete: i === 1
        } : null,
        result: i === 1 ? {
          winner: teams[team1Index]._id,
          winType: 'wickets',
          winMargin: 8,
          description: 'Team won by 8 wickets'
        } : null,
        manOfTheMatch: i === 1 ? { player: team1Players[0]._id, reason: 'Best performance' } : null
      });
      matches.push(match);
      console.log(`  ✓ Match ${match.matchNumber}: ${teams[team1Index].shortName} vs ${teams[team2Index].shortName} (${match.status})`);
    }

    // ==================== SUMMARY ====================
    console.log('\n' + '='.repeat(50));
    console.log('SEED DATA CREATED SUCCESSFULLY!');
    console.log('='.repeat(50));
    console.log('\nTest Credentials:');
    console.log('─────────────────────────────────────────');
    for (const userData of userRoles) {
      console.log(`  ${userData.email} / password123 (${userData.role})`);
    }
    console.log('\nData Summary:');
    console.log('─────────────────────────────────────────');
    console.log(`  • Tournament: ${tournament.name}`);
    console.log(`  • Teams: ${teams.length}`);
    console.log(`  • Players: ${players.length}`);
    console.log(`  • Matches: ${matches.length}`);
    console.log(`  • Auction Status: ${auction.status}`);
    console.log('─────────────────────────────────────────\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seedData();

