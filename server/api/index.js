// Vercel serverless entry. The Express app is exported by server.js;
// Vercel invokes it as the handler for every route (see vercel.json).
const app = require("../server");

module.exports = app;
