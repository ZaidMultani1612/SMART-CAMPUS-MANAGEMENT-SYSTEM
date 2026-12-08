const mongoose = require('mongoose');
require('dotenv').config();
const { seedMongoOnStartup } = require('./utils/seedMongo');

const runSeed = async () => {
  console.log('🌱 Starting Smart Campus MongoDB Seed Process...');
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_campus_mongo';

  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
    console.log('✅ Connected to MongoDB.');
    await seedMongoOnStartup(true);
    await mongoose.disconnect();
    console.log('\n🎉 SMART CAMPUS MONGODB SEED COMPLETED!');
    console.log('Default Seeded Accounts (Password for all: password123)');
    console.log('1. Admin:   admin@smartcampus.edu');
    console.log('2. Faculty: sarah.mitchell@smartcampus.edu');
    console.log('3. Student: alex.johnson@student.smartcampus.edu');
    process.exit(0);
  } catch (err) {
    console.error('❌ MongoDB seed error:', err.message);
    process.exit(1);
  }
};

runSeed();
