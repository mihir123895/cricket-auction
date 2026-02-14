const mongoose = require('mongoose');
const Match = require('./src/models/Match');

const cleanup = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/cricketDB');
    console.log('✅ Connected to MongoDB');

    // Delete all matches
    const result = await Match.deleteMany({});
    console.log(`✅ Deleted ${result.deletedCount} matches`);

    // Drop ALL indexes except _id
    try {
      await Match.collection.dropIndexes();
      console.log('✅ Dropped all indexes');
    } catch (e) {
      console.log('⚠️ Error dropping indexes (that\'s ok):', e.message);
    }

    // Recreate fresh indexes from schema
    await Match.collection.createIndexes();
    console.log('✅ Recreated indexes from schema');

    console.log('✅ Cleanup complete!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

cleanup();
