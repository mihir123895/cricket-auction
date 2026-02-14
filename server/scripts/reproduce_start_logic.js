const mongoose = require('mongoose');

const id1 = new mongoose.Types.ObjectId();
const id2 = new mongoose.Types.ObjectId();

const team1 = { _id: id1, name: 'Team 1' };
const team2 = { _id: id2, name: 'Team 2' };

const match = {
    team1: team1, // Populated
    team2: team2, // Populated
    toss: {
        winner: id2, // Team 2 wins
        decision: 'bowl' // Decides to bowl
    }
};

// Logic from matchController.js
// match.toss.winner is an ObjectId. match.team1._id is an ObjectId.
// We need to simulate .equals() behavior.

// Mocking .equals because it defaults to reference equality for simple objects, 
// but Mongoose ObjectIds have a specific .equals method.
// Let's use real ObjectIds.
const winnerId = match.toss.winner;
const team1Id = match.team1._id;

// Logic
const battingFirst = match.toss.decision === 'bat' ? match.toss.winner :
    (winnerId.equals(team1Id) ? match.team2._id : match.team1._id);

console.log('Team 1 ID:', id1.toString());
console.log('Team 2 ID:', id2.toString());
console.log('Toss Winner:', match.toss.winner.toString());
console.log('Decision:', match.toss.decision);
console.log('Batting First ID:', battingFirst.toString());

if (battingFirst.toString() === id1.toString()) {
    console.log('Result: Team 1 bats first (CORRECT)');
} else {
    console.log('Result: Team 2 bats first (INCORRECT)');
}
