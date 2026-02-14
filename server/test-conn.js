require('dotenv').config();
const mongoose = require('mongoose');

(async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log('OK - connected to', conn.connection.host);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('CONNECT ERROR:');
    console.error(err);
    process.exit(1);
  }
})();
