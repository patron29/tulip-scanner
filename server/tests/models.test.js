const request = require('supertest');
const { app, connect, empty, disconnect, createUser, muteErrors } = require('./helpers');
const User = require('../models/User');
const Product = require('../models/Product');
const RateLimit = require('../models/RateLimit');

beforeAll(async () => {
  await connect();
  await Promise.all([User.init(), Product.init()]);
});
beforeEach(empty);
afterAll(disconnect);
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('User', () => {
  test('changing the name keeps the password working', async () => {
    const user = await createUser({ password: 'secret1' });
    user.name = 'Renamed';
    await user.save();
    const stored = await User.findById(user._id);
    expect(await stored.comparePassword('secret1')).toBe(true);
    expect(await stored.comparePassword('secret2')).toBe(false);
  });

  test('needs a password unless Google or Apple vouches for the person', async () => {
    const fields = { email: 'x@example.com', name: 'X' };
    await expect(new User(fields).validate()).rejects.toThrow(/password/);
    await expect(new User({ ...fields, googleId: 'g' }).validate()).resolves.toBeUndefined();
    await expect(new User({ ...fields, appleId: 'a' }).validate()).resolves.toBeUndefined();
  });

  test('leaves the password out of JSON', async () => {
    const user = await createUser();
    expect(user.password).toBeTruthy();
    expect(JSON.parse(JSON.stringify(user))).not.toHaveProperty('password');
  });

  test('two accounts cannot share an address', async () => {
    await createUser({ email: 'same@example.com' });
    await expect(createUser({ email: 'SAME@example.com' })).rejects.toMatchObject({ code: 11000 });
  });

  test.each([
    ['free', 4, true, 1],
    ['free', 5, false, 0],
    ['free', 9, false, 0],
    ['basic', 99, true, 1],
    ['basic', 100, false, 0],
    ['premium', 100000, true, 'unlimited'],
    ['gold', 5, false, 0], // a plan that no longer exists counts as free
  ])('%s after %i scans: may scan %s, %s left', (tier, scansThisMonth, allowed, left) => {
    const user = new User({ email: 'a@example.com', name: 'A', scansThisMonth });
    user.tier = tier;
    expect(user.canScan()).toBe(allowed);
    expect(user.getScansRemaining()).toBe(left);
  });

  describe('a new month', () => {
    // Only the date is fake; the database driver needs real timers
    const at = (now) =>
      jest.useFakeTimers({
        now,
        doNotFake: [
          'hrtime', 'nextTick', 'performance', 'queueMicrotask', 'setImmediate', 'clearImmediate',
          'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout',
        ],
      });
    // Built from local time, as the model reads it, so any time zone gives the same answer
    const lastSecond = new Date(2026, 11, 31, 23, 59, 59);

    test('starts at midnight, also across the year', async () => {
      const user = await createUser({ scansThisMonth: 5, lastScanReset: new Date(2026, 11, 1) });
      at(lastSecond);
      expect(user.canScan()).toBe(false);
      at(new Date(2027, 0, 1, 0, 0, 0));
      expect(user.canScan()).toBe(true);
      await user.incrementScans();
      expect(user.scansThisMonth).toBe(1);
      expect(user.lastScanReset).toEqual(new Date(2027, 0, 1));
    });

    test('is also seen when a whole year has passed', () => {
      const user = new User({ scansThisMonth: 5, lastScanReset: new Date(2025, 11, 31) });
      at(lastSecond);
      expect(user.canScan()).toBe(true);
    });
  });
});

test('two products cannot share a barcode', async () => {
  await Product.create({ barcode: '1', name: 'One' });
  await expect(Product.create({ barcode: '1', name: 'Two' })).rejects.toMatchObject({ code: 11000 });
});

describe('the counter behind the sign-in limits', () => {
  const login = () => request(app).post('/api/auth/login').send({ email: 'a@example.com', password: 'x' });

  test('counts when two first attempts create the counter at the same moment', async () => {
    jest.spyOn(RateLimit, 'findOneAndUpdate')
      .mockRejectedValueOnce(Object.assign(new Error('duplicate key'), { code: 11000 }));
    expect((await login()).statusCode).toBe(401);
    expect((await RateLimit.find()).map(({ hits }) => hits)).toEqual([1, 1]);
  });

  test('lets nobody sign in while attempts cannot be counted', async () => {
    muteErrors();
    await createUser({ email: 'a@example.com', password: 'x-right' });
    jest.spyOn(RateLimit, 'findOneAndUpdate').mockRejectedValue(new Error('detail'));
    const res = await request(app).post('/api/auth/login').send({ email: 'a@example.com', password: 'x-right' });
    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ success: false, message: 'Something went wrong!' });
  });
});
