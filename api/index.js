// Vercel serverless entry for the joined project. The Express app lives
// in server/ (formerly the standalone tulip-backend) and already exports
// itself without listening when VERCEL is set.
const app = require("../server/server");

module.exports = app;
