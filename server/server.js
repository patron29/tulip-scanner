const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('./config/db');

// Load environment variables
dotenv.config();

// Fail loudly at boot when production config is missing, instead of
// crashing later inside a request (JWT sign/verify, DB connect).
if (process.env.NODE_ENV === 'production') {
  const missing = ['MONGODB_URI', 'JWT_SECRET'].filter(
    (key) => !process.env[key]
  );
  if (missing.length > 0) {
    console.error(
      `FATAL: missing required environment variable(s): ${missing.join(', ')}. ` +
      'Set them in the Render dashboard (Environment). See docs/DEPLOY.md.'
    );
    process.exit(1);
  }
  if (!process.env.FRONTEND_URL) {
    console.warn(
      'WARNING: FRONTEND_URL is not set; CORS will only allow ' +
      'http://localhost:3000 and the deployed frontend will be blocked.'
    );
  }
}

// Initialize express
const app = express();

// Connect to database (skip in test environment)
if (process.env.NODE_ENV !== 'test') {
  connectDB();
}

// Middleware
// FRONTEND_URL may be one origin or a comma-separated list. Trailing
// slashes are stripped: a pasted "https://app.vercel.app/" would
// otherwise never match the browser's Origin header and CORS would
// silently block every request.
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);
app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/scans', require('./routes/scans'));
app.use('/api/products', require('./routes/products'));

// Health check route (also Render's healthCheckPath). Reports the
// database connection state so a deploy smoke test can tell "API up,
// DB down" apart from fully healthy.
app.get('/api/health', (req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    success: true,
    message: 'Tulip API is running',
    database: dbStates[mongoose.connection.readyState] || 'unknown',
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    success: false, 
    message: 'Something went wrong!' 
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    message: 'Route not found' 
  });
});

// Export app for testing
module.exports = app;

// Start server only if not in test mode
if (process.env.NODE_ENV !== 'test') {
  const PORT = process.env.PORT || 5001;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}