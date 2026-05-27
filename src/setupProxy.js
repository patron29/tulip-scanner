// src/setupProxy.js
const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function(app) {
  // Add custom headers to all responses
  app.use((req, res, next) => {
    res.setHeader('ngrok-skip-browser-warning', 'true');
    next();
  });

  // Proxy API calls to the backend server (HTTPS)
  app.use(
    '/api',
    createProxyMiddleware({
      target: 'https://localhost:5001',
      changeOrigin: true,
      secure: false, // Allow self-signed certificates
      headers: {
        'ngrok-skip-browser-warning': 'true'
      }
    })
  );
};