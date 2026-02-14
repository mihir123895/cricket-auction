const mongoose = require('mongoose');
const path = require('path');

// Ensure models can be required correctly
require(path.join(__dirname, '..', 'src', 'models', 'Tournament'));
const Tournament = require(path.join(__dirname, '..', 'src', 'models', 'Tournament'));

const uri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/cricketDB';

(async () => {
  try {
    console.log('Connecting to MongoDB...');
    console.log('URI:', uri.replace(/:[^:]+@/, ':***@')); // Hide password in log
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
    const db = mongoose.connection.db;
    const coll = db.collection('tournaments');

    console.log('Fetching existing indexes...');
    const indexes = await coll.indexes();

    // Try to find the problematic index by common name or by key pattern
    let idx = indexes.find(i => i.name === 'organizerId_1_slug_1');
    if (!idx) {
      idx = indexes.find(i => {
        const k = i.key || {};
        return k.organizerId === 1 && k.slug === 1;
      });
    }

    if (idx) {
      console.log('Dropping index:', idx.name);
      await coll.dropIndex(idx.name);
      console.log('Dropped index', idx.name);
    } else {
      console.log('No organizerId+slug index found. Nothing to drop.');
    }

    console.log('Syncing model indexes (Tournament.syncIndexes())...');
    // Require model again to ensure schema/indexes are registered
    await Tournament.syncIndexes();
    console.log('syncIndexes() complete. Current indexes:');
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