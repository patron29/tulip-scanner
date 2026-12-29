const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const { connectDB, requireDatabase } = require('./config/db');
const { checkEnv, allowedOrigins } = require('./config/env');

// Load environment variables
dotenv.config();

// Initialize express
const app = express();

// Number of proxies in front of the API, so req.ip is the visitor's address
// and not the proxy's. Vercel always has one; elsewhere set TRUST_PROXY.
const proxies = process.env.VERCEL ? 1 : Number(process.env.TRUST_PROXY) || 0;
app.set('trust proxy', proxies);

// Connect to database (skip in test environment)
if (process.env.NODE_ENV !== 'test') {
  checkEnv();
  connectDB();
}

// Middleware
app.use(cors({
  origin: allowedOrigins(),
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use(['/api/auth', '/api/scans', '/api/products'], requireDatabase);
app.use('/api/auth', require('./routes/auth'));
app.use('/api/scans', require('./routes/scans'));
app.use('/api/products', require('./routes/products'));
app.use('/api/foods', require('./routes/foods')); // works without the database

// Health check route. Reports the database state too, so "API up, database
// down" can be told apart from fully healthy.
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
app.use((err, req, res, _next) => {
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

// Start server only if not in test mode, and never on Vercel — the
// exported app is the serverless handler there.
if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
  const PORT = process.env.PORT || 5001;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}
