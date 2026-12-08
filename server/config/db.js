const mongoose = require('mongoose');

const connectDB = async () => {
  if (!process.env.MONGODB_URI) {
    console.error(
      'FATAL: MONGODB_URI is not set. Set it in server/.env locally, ' +
      'or in the Render dashboard (Environment) in production. ' +
      'See docs/DEPLOY.md.'
    );
    process.exit(1);
  }
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB Connected Successfully');
  } catch (error) {
    console.error('MongoDB Connection Error:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
