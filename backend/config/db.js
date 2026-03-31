const mongoose = require('mongoose');

const connectDB = async () => {
  const atlasURI = process.env.MONGODB_URI;
  const localURI = 'mongodb://127.0.0.1:27017/timetable_db';

  // Try Atlas first, fallback to local
  const uris = [atlasURI, localURI].filter(Boolean);

  for (const uri of uris) {
    try {
      const isLocal = uri.includes('127.0.0.1') || uri.includes('localhost');
      console.log(`🔄 Connecting to ${isLocal ? 'Local MongoDB' : 'MongoDB Atlas'}...`);

      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });

      console.log(`✅ MongoDB connected: ${isLocal ? 'Local (localhost:27017)' : 'Atlas'}`);
      return;
    } catch (err) {
      console.warn(`⚠️  Failed: ${err.message}`);
    }
  }

  console.error('❌ All MongoDB connection attempts failed. Server will run without DB.');
};

module.exports = connectDB;
