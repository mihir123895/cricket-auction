const mongoose = require('mongoose');
const path = require('path');

// Ensure models can be required correctly
require(path.join(__dirname, '..', 'src', 'models', 'Auction'));
const Auction = require(path.join(__dirname, '..', 'src', 'models', 'Auction'));

const uri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/cricketDB';

(async () => {
  try {
    console.log('Connecting to MongoDB...');
    console.log('URI:', uri.replace(/:[^:]+@/, ':***@')); // Hide password in log
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
    const db = mongoose.connection.db;
    const coll = db.collection('auctions');

    console.log('Fetching existing indexes...');
    const indexes = await coll.indexes();

    // Try to find the problematic index by common name or by key pattern
    let idx = indexes.find(i => i.name === 'organizerId_1_tournamentId_1');
    if (!idx) {
      idx = indexes.find(i => {
        const k = i.key || {};
        return k.organizerId === 1 && k.tournamentId === 1;
      });
    }

    if (idx) {
      console.log('Dropping index:', idx.name);
      await coll.dropIndex(idx.name);
      console.log('Dropped index', idx.name);
    } else {
      console.log('No organizerId+tournamentId index found. Nothing to drop.');
    }

    console.log('Done. Auction collection is now clean.');
    console.log('Current indexes:');
    console.log(await coll.indexes());

    await mongoose.disconnect();
    console.log('Done.');
    process.exit(0);
  } catch (err) {
    console.error('Error during index fix:', err);
    try { await mongoose.disconnect(); } catch (e) {}
    process.exit(1);
  }
})();