require('dotenv').config();
const mongoose = require('mongoose');
const dns = require('dns');

// Force IPv4 and use Google DNS
dns.setServers(['8.8.8.8', '8.8.4.4']);

(async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });
    console.log('✓ Connected to', conn.connection.host);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('✗ Connection failed:');
    console.error(err.message);
    process.exit(1);
  }
})();
