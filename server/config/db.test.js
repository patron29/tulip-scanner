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
    expect((await request(app).get('/api/health')).statusCode).toBe(200);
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
