const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../server');
const User = require('../models/User');
const Product = require('../models/Product');

const barcode = '012000161551';
let user;
let token;

beforeAll(() => mongoose.connect(process.env.MONGODB_TEST_URI));
beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Product.deleteMany({})]);
  await Product.create({ barcode, name: 'Cola & Lime', brand: 'Fizz' });
  user = await User.create({ email: 'p@example.com', password: 'secret1', name: 'P' });
  token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);
});
afterAll(async () => {
  await Promise.all([User.deleteMany({}), Product.deleteMany({})]);
  await mongoose.connection.close();
});

const get = (path) =>
  request(app).get(`/api/${path}`).set('Authorization', `Bearer ${token}`);
const scan = () => get(`products/scan/${barcode}`);

describe('GET /api/products/scan/:barcode', () => {
  // The shape src/services/productService.js reads
  test('reports the scans that are left', async () => {
    const res = await scan();
    expect(res.statusCode).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      data: { product: { barcode }, scansRemaining: 4, scansThisMonth: 1 },
    });
  });

  test('stops at the monthly limit', async () => {
    await User.updateOne({ _id: user._id }, { scansThisMonth: 5 });
    const res = await scan();
    expect(res.statusCode).toBe(403);
    expect(res.body).toMatchObject({ success: false, message: expect.stringMatching(/no scans remaining/i) });
  });

  test('starts a new quota in a new month', async () => {
    const lastMonth = new Date();
    lastMonth.setDate(0);
    await User.updateOne({ _id: user._id }, { scansThisMonth: 5, lastScanReset: lastMonth });

    const me = await get('auth/me');
    expect(me.body.data.user.scansRemaining).toBe(5);

    await User.updateOne({ _id: user._id }, { scansThisMonth: 5, lastScanReset: lastMonth });
    const res = await scan();
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toMatchObject({ scansRemaining: 4, scansThisMonth: 1 });
  });

  test('premium has no limit', async () => {
    await User.updateOne({ _id: user._id }, { tier: 'premium', scansThisMonth: 500 });
    expect((await scan()).body.data.scansRemaining).toBe('unlimited');
  });
});

describe('GET /api/products/prices/:barcode', () => {
  test('gives shop search links and no invented prices', async () => {
    const res = await get(`products/prices/${barcode}`);
    expect(res.statusCode).toBe(200);
    const { onlinePrices, priceStats, retailerLinks } = res.body.data;
    expect(onlinePrices).toEqual([]);
    expect(priceStats).toBeNull();
    expect(retailerLinks.length).toBeGreaterThan(0);
    for (const link of retailerLinks) {
      expect(link.searchUrl).toMatch(/^https:\/\/.+Fizz%20Cola%20%26%20Lime$/);
    }
  });

  test('answers 404 for an unknown product', async () => {
    expect((await get('products/prices/999')).statusCode).toBe(404);
  });
});

test('saved products use the same answer shape', async () => {
  const res = await get('products/saved');
  expect(res.body).toEqual({ success: true, data: [] });
});
