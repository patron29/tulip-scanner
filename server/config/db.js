const mongoose = require('mongoose');

let connectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!process.env.MONGODB_URI) {
    console.error('MongoDB Connection Error: MONGODB_URI is not set');
    return null;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 })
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

// Runs before every route that needs the database. Connecting again here lets a
// function instance recover when its first attempt failed, and a missing
// database gets a clear answer at once instead of a timeout.
const requireDatabase = async (req, res, next) => {
  if (await connectDB()) return next();
  res.status(503).json({
    success: false,
    message: 'Accounts are not available right now. Please try again later.'
  });
};

module.exports = { connectDB, requireDatabase };
