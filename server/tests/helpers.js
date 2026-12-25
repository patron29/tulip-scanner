const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../server');
const User = require('../models/User');
const Product = require('../models/Product');
const Scan = require('../models/Scan');
const RateLimit = require('../models/RateLimit');

const connect = () => mongoose.connect(process.env.MONGODB_TEST_URI);
const empty = () => Promise.all([User, Product, Scan, RateLimit].map((model) => model.deleteMany({})));
const disconnect = async () => {
  await empty();
  await mongoose.connection.close();
};

const tokenFor = (user, options) => jwt.sign({ userId: user._id }, process.env.JWT_SECRET, options);

let people = 0;
const createUser = (fields = {}) => {
  people += 1;
  return User.create({ email: `person${people}@example.com`, password: 'secret1', name: 'Person', ...fields });
};

// Requests with this person's token: as(user).get('/scans/history')
const as = (user) => {
  const call = (method) => (path) => request(app)[method](`/api${path}`).set('Authorization', `Bearer ${tokenFor(user)}`);
  return { get: call('get'), post: call('post'), put: call('put'), delete: call('delete') };
};

// Routes log the errors they hide from the caller. Keeps that out of the output.
const muteErrors = () => jest.spyOn(console, 'error').mockImplementation(() => {});

module.exports = { app, connect, empty, disconnect, tokenFor, createUser, as, muteErrors };
