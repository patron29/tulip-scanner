const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');

// No test here connects: mongoose.connect is always replaced.
describe('when the database is not there', () => {
  const saved = { uri: process.env.MONGODB_URI, vercel: process.env.VERCEL };
  const restore = (key, value) => {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  };
  let connect;

  beforeEach(() => {
    process.env.VERCEL = '1';
    connect = jest.spyOn(mongoose, 'connect');
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });
  afterEach(() => {
    jest.restoreAllMocks();
    restore('MONGODB_URI', saved.uri);
    restore('VERCEL', saved.vercel);
  });

  test('sign-in says so at once when no database is set up', async () => {
    delete process.env.MONGODB_URI;
    const res = await request(app).post('/api/auth/login').send({ email: 'a@example.com', password: 'x' });
    expect(res.statusCode).toBe(503);
    expect(res.body).toEqual({ success: false, message: expect.stringMatching(/not available/) });
    expect(connect).not.toHaveBeenCalled();
    const health = await request(app).get('/api/health');
    expect(health.statusCode).toBe(200);
    expect(health.body.database).toBe('disconnected');
  });

  test('tries to connect again after a failed attempt', async () => {
    process.env.MONGODB_URI = 'mongodb://database.invalid/x';
    connect.mockRejectedValueOnce(new Error('unreachable')).mockResolvedValueOnce(mongoose);

    const me = () => request(app).get('/api/auth/me');
    expect((await me()).statusCode).toBe(503);
    expect((await me()).statusCode).toBe(401); // connected, so now it asks for a token
    expect(connect).toHaveBeenCalledTimes(2);
  });
});

describe('a computer that cannot reach its database', () => {
  const saved = { uri: process.env.MONGODB_URI, vercel: process.env.VERCEL };
  afterEach(() => {
    jest.restoreAllMocks();
    process.env.MONGODB_URI = saved.uri;
    if (saved.vercel !== undefined) process.env.VERCEL = saved.vercel;
  });

  test('stops the server, and visitors at the same time share one attempt', async () => {
    delete process.env.VERCEL;
    process.env.MONGODB_URI = 'mongodb://database.invalid/x';
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const exit = jest.spyOn(process, 'exit').mockImplementation(() => {});
    const connect = jest.spyOn(mongoose, 'connect').mockRejectedValue(new Error('unreachable'));

    let connectDB; // a fresh copy, which has not connected before
    jest.isolateModules(() => {
      jest.doMock('mongoose', () => mongoose);
      ({ connectDB } = require('./db'));
    });
    jest.dontMock('mongoose');
    expect(await Promise.all([connectDB(), connectDB()])).toEqual([null, null]);
    expect(connect).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledWith(1);
  });
});
