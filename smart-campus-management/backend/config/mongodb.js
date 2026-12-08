const mongoose = require('mongoose');
require('dotenv').config();
const { seedMongoOnStartup } = require('../utils/seedMongo');

let isConnected = false;

const connectMongoDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_campus_mongo';

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });

    isConnected = true;
    console.log(`✅ MongoDB connected successfully: ${conn.connection.host}/${conn.connection.name}`);
    await seedMongoOnStartup();
    return true;
  } catch (error) {
    isConnected = false;
    console.warn(`⚠️  MongoDB Connection Notice: ${error.message}`);
    console.warn('   Running with MongoDB fallback mode for document logging & feedback.');
    return false;
  }
};

const getIsConnected = () => isConnected;

module.exports = {
  connectMongoDB,
  getIsConnected
};
