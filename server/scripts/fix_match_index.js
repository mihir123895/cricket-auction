const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

// Ensure models can be required correctly
const Match = require(path.join(__dirname, '..', 'src', 'models', 'Match'));

const uri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/cricketDB';

(async () => {
    try {
        console.log('Connecting to MongoDB...');
        // Mask password in logs if present
        const logUri = uri.replace(/:([^:@]+)@/, ':****@');
        console.log('URI:', logUri);

        await mongoose.connect(uri);

        // Calculate the collection name from the model
        const collectionName = Match.collection.name;
        const db = mongoose.connection.db;
        const coll = db.collection(collectionName);

        console.log(`Fetching indexes for collection: ${collectionName}...`);
        const indexes = await coll.indexes();
        console.log('Current Indexes:', indexes.map(i => i.name));

        // The problematic index name from the user error:
        // organizerId_1_tournamentId_1_matchNumber_1
        const indexName = 'organizerId_1_tournamentId_1_matchNumber_1';

        let idx = indexes.find(i => i.name === indexName);

        if (idx) {
            console.log(`Found problematic index: ${idx.name}`);
            console.log('Dropping index...');
            await coll.dropIndex(idx.name);
            console.log(`Successfully dropped index: ${idx.name}`);
        } else {
            console.log(`Index "${indexName}" not found. Checking for similar patterns...`);
            // Fallback: check by key pattern if name doesn't match
            idx = indexes.find(i => {
                const k = i.key || {};
                return k.organizerId === 1 && k.tournamentId === 1 && k.matchNumber === 1;
            });

            if (idx) {
                console.log(`Found index by pattern: ${idx.name}`);
                await coll.dropIndex(idx.name);
                console.log(`Successfully dropped index: ${idx.name}`);
            } else {
                console.log('No matching organizerId+tournamentId+matchNumber index found.');
            }
        }

        console.log('Syncing model indexes (Match.syncIndexes())...');
        await Match.syncIndexes();
        console.log('syncIndexes() complete.');

        const newIndexes = await coll.indexes();
        console.log('Updated Indexes:', newIndexes.map(i => i.name));

        await mongoose.disconnect();
        console.log('Done.');
        process.exit(0);
    } catch (err) {
        console.error('Error during index fix:', err);
        try { await mongoose.disconnect(); } catch (e) { }
        process.exit(1);
    }
})();
