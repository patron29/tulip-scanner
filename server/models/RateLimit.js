// models/RateLimit.js
const mongoose = require('mongoose');

// One counter per limited key. Kept in the database because on Vercel each
// function instance has its own memory, so a counter there would not add up.
const rateLimitSchema = new mongoose.Schema({
  _id: String,
  hits: { type: Number, required: true },
  // MongoDB deletes the counter by itself once this time has passed.
  resetAt: { type: Date, required: true, expires: 0 }
});

module.exports = mongoose.model('RateLimit', rateLimitSchema);
