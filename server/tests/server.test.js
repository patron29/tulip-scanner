const request = require('supertest');
const { app, connect, disconnect, muteErrors } = require('./helpers');

beforeAll(connect);
afterAll(disconnect);
afterEach(() => jest.restoreAllMocks());

describe('the API as a whole', () => {
  test('answers an unknown route with 404 in the usual shape', async () => {
    const res = await request(app).get('/api/nothing-here');
    expect(res.statusCode).toBe(404);
    expect(res.body).toEqual({ success: false, message: 'Route not found' });
  });

  test('answers a broken JSON body without showing what went wrong inside', async () => {
    muteErrors();
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect(res.statusCode).toBeGreaterThanOrEqual(400);
    expect(res.body).toEqual({ success: false, message: 'Something went wrong!' });
  });

  test('lets the web app call it, and no other site', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'https://elsewhere.example');
    expect(res.headers['access-control-allow-origin']).not.toBe('https://elsewhere.example');
    expect(res.headers['access-control-allow-origin']).not.toBe('*');
  });

  test('the Vercel entry is the same app', () => {
    expect(require('../../api/index')).toBe(app);
  });
});

describe('starting', () => {
  const saved = { ...process.env };
  afterEach(() => {
    for (const key of ['NODE_ENV', 'VERCEL', 'PORT', 'TRUST_PROXY']) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  });

  // Loads a new copy of server.js. Nothing listens and nothing connects.
  const start = (env) => {
    Object.assign(process.env, env);
    jest.spyOn(console, 'log').mockImplementation(() => {});
    const connectDB = jest.fn();
    const listen = jest.fn((_port, ready) => ready());
    let started;
    jest.isolateModules(() => {
      jest.doMock('../config/db', () => ({ connectDB, requireDatabase: (_req, _res, next) => next() }));
      const freshExpress = require('express');
      freshExpress.application.listen = listen;
      started = require('../server');
    });
    jest.dontMock('../config/db');
    return { connectDB, listen, started };
  };

  test('on a computer it connects and listens on the port from the settings', () => {
    const { connectDB, listen } = start({ NODE_ENV: 'development', PORT: '6123' });
    expect(connectDB).toHaveBeenCalledTimes(1);
    expect(listen).toHaveBeenCalledWith('6123', expect.any(Function));
  });

  test('without a port it uses 5001', () => {
    process.env.PORT = '';
    const { listen } = start({ NODE_ENV: 'development' });
    expect(listen).toHaveBeenCalledWith(5001, expect.any(Function));
  });

  test('on Vercel it connects but does not listen, and trusts the one proxy', () => {
    const { connectDB, listen, started } = start({ NODE_ENV: 'production', VERCEL: '1' });
    expect(connectDB).toHaveBeenCalledTimes(1);
    expect(listen).not.toHaveBeenCalled();
    expect(started.get('trust proxy')).toBe(1);
  });

  test('elsewhere the number of proxies comes from TRUST_PROXY', () => {
    expect(start({ NODE_ENV: 'test', TRUST_PROXY: '2' }).started.get('trust proxy')).toBe(2);
  });
});
