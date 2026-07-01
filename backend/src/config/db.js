const mongoose = require('mongoose');
const { MONGO_URI } = require('./env');

mongoose.set('strictQuery', true);

async function  connectDB()  {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');
  } catch (error) {
    console.error('Error connecting to MongoDB:', error);
    process.exit(1);
  }
};

module.exports = connectDB;