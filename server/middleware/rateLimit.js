// middleware/rateLimit.js
const crypto = require('crypto');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const RateLimit = require('../models/RateLimit');

const MINUTE = 60 * 1000;

// Counter store for express-rate-limit, see models/RateLimit.js for why.
class MongoStore {
  constructor(name) {
    this.name = name;
  }

  init({ windowMs }) {
    this.windowMs = windowMs;
  }

  // Keys contain addresses and emails, so only a hash is stored.
  id(key) {
    return crypto.createHash('sha256').update(`${this.name}:${key}`).digest('hex');
  }

  async increment(key) {
    try {
      return await this.count(key);
    } catch (error) {
      // Two first attempts at the same moment: the counter exists now.
      if (error.code === 11000) return this.count(key);
      throw error;
    }
  }

  async count(key) {
    const _id = this.id(key);
    const now = Date.now();
    const counter =
      (await RateLimit.findOneAndUpdate(
        { _id, resetAt: { $gt: new Date(now) } },
        { $inc: { hits: 1 } },
        { returnDocument: 'after' }
      )) ||
      (await RateLimit.findOneAndUpdate(
        { _id },
        { $set: { hits: 1, resetAt: new Date(now + this.windowMs) } },
        { returnDocument: 'after', upsert: true }
      ));
    return { totalHits: counter.hits, resetTime: counter.resetAt };
  }

  async decrement(key) {
    await RateLimit.updateOne({ _id: this.id(key), hits: { $gt: 0 } }, { $inc: { hits: -1 } });
  }

  async resetKey(key) {
    await RateLimit.deleteOne({ _id: this.id(key) });
  }
}

const limiter = (name, options) =>
  rateLimit({
    windowMs: 15 * MINUTE,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    store: new MongoStore(name),
    message: { success: false, message: 'Too many attempts. Please wait a few minutes and try again.' },
    ...options
  });

const accountKey = (req) =>
  `${ipKeyGenerator(req.ip)}|${String(req.body?.email ?? '').trim().toLowerCase()}`;

// Everything that signs someone in or creates an account, per address.
const signInLimiter = limiter('sign-in', { limit: 100 });

// Password attempts for one account from one address. A correct password
// clears the counter (see clearLoginAttempts).
const loginLimiter = limiter('login', { limit: 10, keyGenerator: accountKey });

const clearLoginAttempts = (req) => loginLimiter.resetKey(accountKey(req));

module.exports = { signInLimiter, loginLimiter, clearLoginAttempts };
