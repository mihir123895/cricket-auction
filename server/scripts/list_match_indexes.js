const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const Match = require(path.join(__dirname, '..', 'src', 'models', 'Match'));

const uri = process.env.MONGODB_URI || process.env.MONGO_URI;

(async () => {
    try {
        await mongoose.connect(uri);

        const collectionName = Match.collection.name;
        const db = mongoose.connection.db;
        const coll = db.collection(collectionName);

        const indexes = await coll.indexes();

        const outputPath = path.join(__dirname, 'match_indexes.txt');
        fs.writeFileSync(outputPath, JSON.stringify(indexes, null, 2));

        await mongoose.disconnect();
        process.exit(0);
    } catch (err) {
        const outputPath = path.join(__dirname, 'match_indexes_error.txt');
        fs.writeFileSync(outputPath, err.toString());
        process.exit(1);
    }
})();
