console.log('Node is working');
console.log('CWD:', process.cwd());
try {
    const mongoose = require('mongoose');
    console.log('Mongoose version:', mongoose.version);
} catch (e) {
    console.error('Mongoose not found');
}
