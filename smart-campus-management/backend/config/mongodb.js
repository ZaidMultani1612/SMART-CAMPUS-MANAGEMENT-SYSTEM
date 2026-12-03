const mongoose = require('mongoose');
require('dotenv').config();

let isConnected = false;

const connectMongoDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb+srv://zymultani_db_user:C3i7zPYGCWzHmmHr@cluster0.t7qb718.mongodb.net/';

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
      socketTimeoutMS: 45000
    });

    isConnected = true;
    console.log(`✅ MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return true;
  } catch (error) {
    isConnected = false;
    console.error(`❌ MongoDB connection failed: ${error.message}`);
    console.error('   Start MongoDB locally (port 27017) or set MONGO_URI in backend/.env');
    process.exit(1);
  }
};

const getIsConnected = () => isConnected || mongoose.connection.readyState === 1;

module.exports = {
  connectMongoDB,
  getIsConnected
};
