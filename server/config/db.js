const mongoose = require('mongoose');

let connectionPromise = null;

const connectDB = async () => {
  if (!process.env.MONGODB_URI) {
    console.error('MongoDB Connection Error: MONGODB_URI is not set');
    return null;
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(process.env.MONGODB_URI)
      .then(() => {
        console.log('MongoDB Connected Successfully');
        return mongoose.connection;
      })
      .catch((error) => {
        connectionPromise = null;
        console.error('MongoDB Connection Error:', error.message);
        // Serverless instances must not exit: /api/health and error handlers
        // still need to respond. Long-lived servers keep the old fail-fast
        // behavior only outside Vercel.
        if (!process.env.VERCEL) {
          process.exit(1);
        }
        return null;
      });
  }

  return connectionPromise;
};

module.exports = connectDB;