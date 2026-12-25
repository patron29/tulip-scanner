const jwt = require('jsonwebtoken');
const request = require('supertest');
const { app, connect, empty, disconnect, tokenFor, createUser, as, muteErrors } = require('./helpers');
const User = require('../models/User');

beforeAll(connect);
beforeEach(empty);
afterAll(disconnect);
afterEach(() => {
  jest.restoreAllMocks();
  delete process.env.DEMO_UPGRADES;
});

const post = (path, body) => request(app).post(`/api/auth/${path}`).send(body);
const lastMonth = () => {
  const date = new Date();
  date.setDate(0);
  return date;
};

describe('POST /api/auth/signup', () => {
  const person = { email: 'New@Example.com', password: 'secret1', name: 'New' };

  test.each(['email', 'password', 'name'])('refuses a sign-up without %s', async (field) => {
    const res = await post('signup', { ...person, [field]: undefined });
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/required fields/);
    expect(await User.countDocuments()).toBe(0);
  });

  test.each(['plain', 'a@b', 'a b@example.com'])('refuses the address "%s"', async (email) => {
    const res = await post('signup', { ...person, email });
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/valid email/);
  });

  test('refuses 5 characters and takes 6', async () => {
    expect((await post('signup', { ...person, password: '12345' })).statusCode).toBe(400);
    expect((await post('signup', { ...person, password: '123456' })).statusCode).toBe(201);
  });

  test('keeps a hash instead of the password, and never sends either back', async () => {
    const res = await post('signup', person);
    const stored = await User.findOne({ email: 'new@example.com' });
    expect(stored.password).toMatch(/^\$2[aby]\$/);
    expect(JSON.stringify(res.body)).not.toContain(person.password);
    expect(JSON.stringify(res.body)).not.toContain(stored.password);
  });

  test('does not take a plan or a scan count from the request', async () => {
    const res = await post('signup', { ...person, tier: 'premium', scansThisMonth: -100 });
    expect(res.body.data.user).toMatchObject({ tier: 'free', scansRemaining: 5, authProvider: 'email' });
  });

  test('sees the same address in capitals as the same account', async () => {
    await post('signup', person);
    const res = await post('signup', { ...person, email: 'NEW@EXAMPLE.COM' });
    expect(res.statusCode).toBe(400);
    expect(await User.countDocuments()).toBe(1);
  });

  test('hides the reason when saving fails', async () => {
    muteErrors();
    jest.spyOn(User.prototype, 'save').mockRejectedValue(new Error('disk full at 10.0.0.1'));
    const res = await post('signup', person);
    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ success: false, message: 'Server error during signup' });
  });
});

describe('POST /api/auth/login', () => {
  test.each([{ email: 'a@example.com' }, { password: 'secret1' }, {}])('refuses %j', async (body) => {
    expect((await post('login', body)).statusCode).toBe(400);
  });

  test('gives the same answer for an unknown address and a wrong password', async () => {
    await createUser({ email: 'known@example.com' });
    const wrong = await post('login', { email: 'known@example.com', password: 'nope' });
    const unknown = await post('login', { email: 'unknown@example.com', password: 'nope' });
    expect(wrong.statusCode).toBe(401);
    expect(unknown.statusCode).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
  });

  test('does not run a query object that is sent as the address', async () => {
    muteErrors();
    await createUser();
    const res = await post('login', { email: { $ne: null }, password: 'secret1' });
    expect(res.statusCode).toBeGreaterThanOrEqual(400);
    expect(res.body.data).toBeUndefined();
  });

  test('an account made with Google cannot be opened with a password', async () => {
    await createUser({ email: 'g@example.com', password: undefined, googleId: 'g-1' });
    expect((await post('login', { email: 'g@example.com', password: 'undefined' })).statusCode).toBe(401);
  });

  test('starts the new month with a full number of scans', async () => {
    await createUser({ email: 'm@example.com', scansThisMonth: 5, lastScanReset: lastMonth() });
    const res = await post('login', { email: 'M@example.com', password: 'secret1' });
    expect(res.body.data.user).toMatchObject({ scansRemaining: 5, scansThisMonth: 0 });
  });

  test('hides the reason when the database fails', async () => {
    muteErrors();
    jest.spyOn(User, 'findOne').mockRejectedValue(new Error('internal detail'));
    const res = await post('login', { email: 'a@example.com', password: 'x' });
    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ success: false, message: 'Server error during login' });
  });
});

describe('who may use a private route', () => {
  const me = (header) => {
    const call = request(app).get('/api/auth/me');
    return header ? call.set('Authorization', header) : call;
  };
  const changeId = (token) => {
    const [head, , signature] = token.split('.');
    const body = Buffer.from(JSON.stringify({ userId: '64b000000000000000000001' })).toString('base64url');
    return [head, body, signature].join('.');
  };

  test('refuses a request without a token', async () => {
    const res = await me();
    expect(res.statusCode).toBe(401);
    expect(res.body.message).toMatch(/No token/);
  });

  test('refuses a token that has expired, and says so', async () => {
    const res = await me(`Bearer ${tokenFor(await createUser(), { expiresIn: -10 })}`);
    expect(res.statusCode).toBe(401);
    expect(res.body.message).toMatch(/expired/i);
  });

  test('refuses a token that somebody else signed', async () => {
    const user = await createUser();
    const res = await me(`Bearer ${jwt.sign({ userId: user._id }, 'another-secret')}`);
    expect(res.statusCode).toBe(401);
    expect(res.body.message).toMatch(/Invalid token/);
  });

  test('refuses a token without a signature', async () => {
    const user = await createUser();
    const unsigned = jwt.sign({ userId: user._id }, null, { algorithm: 'none' });
    expect((await me(`Bearer ${unsigned}`)).statusCode).toBe(401);
  });

  test('refuses a token whose user id was changed', async () => {
    expect((await me(`Bearer ${changeId(tokenFor(await createUser()))}`)).statusCode).toBe(401);
  });

  test('refuses the token of an account that is gone', async () => {
    const user = await createUser();
    await User.deleteOne({ _id: user._id });
    const res = await me(`Bearer ${tokenFor(user)}`);
    expect(res.statusCode).toBe(401);
    expect(res.body.message).toMatch(/User not found/);
  });

  test('refuses everyone when the account cannot be read', async () => {
    const user = await createUser();
    jest.spyOn(User, 'findById').mockRejectedValue(new Error('down'));
    const res = await me(`Bearer ${tokenFor(user)}`);
    expect(res.statusCode).toBe(401);
    expect(res.body).toEqual({ success: false, message: 'Please authenticate.' });
  });

  test.each([
    ['get', '/api/auth/me'],
    ['put', '/api/auth/upgrade'],
    ['put', '/api/auth/downgrade'],
    ['get', '/api/products/scan/12345678'],
    ['get', '/api/products/search?q=x'],
    ['get', '/api/products/saved'],
    ['post', '/api/products/save/1'],
    ['delete', '/api/products/save/1'],
    ['get', '/api/products/prices/1'],
    ['get', '/api/products/1'],
    ['post', '/api/scans'],
    ['get', '/api/scans/history'],
    ['get', '/api/scans/1'],
    ['delete', '/api/scans/1'],
  ])('%s %s needs a token', async (method, path) => {
    expect((await request(app)[method](path)).statusCode).toBe(401);
  });
});

describe('GET /api/auth/me', () => {
  test('never sends the password hash', async () => {
    const user = await createUser();
    const res = await as(user).get('/auth/me');
    expect(res.statusCode).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain(user.password);
  });

  test('hides the reason when the new month cannot be saved', async () => {
    muteErrors();
    const user = await createUser({ lastScanReset: lastMonth() });
    jest.spyOn(User.prototype, 'save').mockRejectedValue(new Error('detail'));
    const res = await as(user).get('/auth/me');
    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ success: false, message: 'Server error' });
  });
});

describe('plans', () => {
  test('an open demo upgrade changes only the person who asked', async () => {
    process.env.DEMO_UPGRADES = 'true';
    const [user, other] = [await createUser(), await createUser()];
    const res = await as(user).put('/auth/upgrade').send({ tier: 'basic', userId: other._id });
    expect(res.body.data.user).toMatchObject({ tier: 'basic', scansRemaining: 100 });

    const stored = await User.findById(user._id);
    expect(stored.subscriptionEndDate.getTime()).toBeGreaterThan(stored.subscriptionStartDate.getTime());
    expect((await User.findById(other._id)).tier).toBe('free');
  });

  test('cancelling clears the dates of the plan', async () => {
    const user = await createUser({ tier: 'premium', subscriptionStartDate: new Date(), subscriptionEndDate: new Date() });
    await as(user).put('/auth/downgrade');
    const stored = await User.findById(user._id);
    expect(stored.tier).toBe('free');
    expect(stored.subscriptionStartDate).toBeNull();
    expect(stored.subscriptionEndDate).toBeNull();
  });

  test.each([
    ['upgrade', 'Server error during upgrade', 'free'],
    ['downgrade', 'Server error during downgrade', 'premium'],
  ])('a failed %s leaves the plan as it was', async (path, message, tier) => {
    muteErrors();
    process.env.DEMO_UPGRADES = 'true';
    const user = await createUser({ tier });
    jest.spyOn(User.prototype, 'save').mockRejectedValue(new Error('detail'));
    const res = await as(user).put(`/auth/${path}`).send({ tier: 'basic' });
    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ success: false, message });
    expect((await User.findById(user._id)).tier).toBe(tier);
  });
});
