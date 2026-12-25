const mongoose = require('mongoose');
const { connect, empty, disconnect, createUser, as, muteErrors } = require('./helpers');
const User = require('../models/User');
const Product = require('../models/Product');

let user;
let cola;

beforeAll(async () => {
  await connect();
  await Product.init(); // the text index that search needs
});
beforeEach(async () => {
  await empty();
  user = await createUser();
  cola = await Product.create({ barcode: '012000161551', name: 'Cola', brand: 'Fizz' });
});
afterAll(disconnect);
afterEach(() => jest.restoreAllMocks());

const openFacts = (answer) => jest.spyOn(globalThis, 'fetch').mockImplementation(async () => answer);

describe('scanning a product that is not stored yet', () => {
  const scan = () => as(user).get('/products/scan/4005808226740');

  test('stores what the open database knows', async () => {
    openFacts({
      ok: true,
      json: async () => ({
        status: 1,
        product: {
          product_name: 'Oat Bar',
          brands: 'Mill',
          categories: 'Snacks',
          ingredients_text: 'oats',
          image_url: 'https://images.example/oat.jpg',
          nutriments: { 'energy-kcal_100g': 410, fat: 9, proteins: 8, carbohydrates: 60, sugars: 20, sodium: 0.1 },
        },
      }),
    });
    expect((await scan()).statusCode).toBe(200);
    expect(await Product.findOne({ barcode: '4005808226740' }).lean()).toMatchObject({
      name: 'Oat Bar',
      brand: 'Mill',
      category: 'Snacks',
      ingredients: 'oats',
      imageUrl: 'https://images.example/oat.jpg',
      nutritionFacts: { calories: 410, fat: 9, protein: 8, carbs: 60, sugar: 20, sodium: 0.1 },
      scanCount: 1,
    });
  });

  test('stores stand-ins for an entry without details', async () => {
    openFacts({ ok: true, json: async () => ({ status: 1, product: {} }) });
    const { product } = (await scan()).body.data;
    expect(product).toMatchObject({ name: 'Unknown Product', brand: 'Unknown Brand', category: 'General', imageUrl: null });
  });

  test.each([
    ['does not know it', { ok: true, json: async () => ({ status: 0 }) }],
    ['answers with an error', { ok: false, status: 503 }],
    ['answers with something that is not JSON', { ok: true, json: async () => { throw new SyntaxError('bad'); } }],
  ])('answers 404 and counts no scan when the open database %s', async (_case, answer) => {
    muteErrors();
    openFacts(answer);
    expect((await scan()).statusCode).toBe(404);
    expect((await User.findById(user._id)).scansThisMonth).toBe(0);
    expect(await Product.countDocuments()).toBe(1);
  });

  test('a stored product is not looked up again', async () => {
    const fetch = openFacts({ ok: false });
    await as(user).get(`/products/scan/${cola.barcode}`);
    await as(user).get(`/products/scan/${cola.barcode}`);
    expect(fetch).not.toHaveBeenCalled();
    expect((await Product.findById(cola._id)).scanCount).toBe(2);
  });

  test('counts no scan when the product cannot be saved', async () => {
    muteErrors();
    jest.spyOn(Product.prototype, 'save').mockRejectedValue(new Error('detail'));
    const res = await as(user).get(`/products/scan/${cola.barcode}`);
    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ success: false, message: 'Error scanning product' });
    expect((await User.findById(user._id)).scansThisMonth).toBe(0);
  });
});

describe('GET /api/products/search', () => {
  test('finds by name and by brand', async () => {
    await Product.create({ barcode: '1', name: 'Soap', brand: 'Clean' });
    for (const q of ['cola', 'FIZZ']) {
      const res = await as(user).get(`/products/search?q=${q}`);
      expect(res.body.data.map(({ name }) => name)).toEqual(['Cola']);
    }
  });

  test('gives an empty list when nothing matches, and 20 at most', async () => {
    expect((await as(user).get('/products/search?q=nothing')).body.data).toEqual([]);
    await Product.insertMany(Array.from({ length: 25 }, (_, i) => ({ barcode: `b${i}`, name: `Tea ${i}` })));
    expect((await as(user).get('/products/search?q=tea')).body.data).toHaveLength(20);
  });

  test('needs a word to search for', async () => {
    expect((await as(user).get('/products/search')).statusCode).toBe(400);
  });

  test('hides the reason when the search fails', async () => {
    muteErrors();
    jest.spyOn(Product, 'find').mockImplementation(() => { throw new Error('detail'); });
    const res = await as(user).get('/products/search?q=cola');
    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ success: false, message: 'Search failed' });
  });
});

describe('saved products', () => {
  const save = (who, id) => as(who).post(`/products/save/${id}`);
  const saved = async (who) => (await as(who).get('/products/saved')).body.data.map(({ name }) => name);
  const ids = (count) => Array.from({ length: count }, () => new mongoose.Types.ObjectId());

  test('are kept for each person apart', async () => {
    const other = await createUser();
    expect((await save(user, cola._id)).statusCode).toBe(200);
    expect(await saved(user)).toEqual(['Cola']);
    expect(await saved(other)).toEqual([]);

    await as(other).delete(`/products/save/${cola._id}`);
    expect(await saved(user)).toEqual(['Cola']);
  });

  test('saving twice keeps one', async () => {
    await save(user, cola._id);
    const again = await save(user, cola._id);
    expect(again.statusCode).toBe(400);
    expect(again.body.message).toMatch(/already saved/);
    expect(await saved(user)).toEqual(['Cola']);
  });

  test('can be removed, and removing again does no harm', async () => {
    await save(user, cola._id);
    expect((await as(user).delete(`/products/save/${cola._id}`)).statusCode).toBe(200);
    expect((await as(user).delete(`/products/save/${cola._id}`)).statusCode).toBe(200);
    expect(await saved(user)).toEqual([]);
  });

  test.each([['free', 10], ['basic', 100]])('the %s plan holds %i', async (tier, limit) => {
    await User.updateOne({ _id: user._id }, { tier, savedProducts: ids(limit - 1) });
    expect((await save(user, cola._id)).statusCode).toBe(200);
    const res = await save(user, new mongoose.Types.ObjectId());
    expect(res.statusCode).toBe(403);
    expect(res.body.message).toContain(`maximum of ${limit} saved products for your ${tier} plan`);
  });

  test('premium has no limit', async () => {
    await User.updateOne({ _id: user._id }, { tier: 'premium', savedProducts: ids(150) });
    expect((await save(user, cola._id)).statusCode).toBe(200);
  });

  test('a product that was deleted since is left out', async () => {
    await save(user, cola._id);
    await Product.deleteOne({ _id: cola._id });
    expect(await saved(user)).toEqual([]);
  });

  test('an id that cannot exist is refused and stores nothing', async () => {
    muteErrors();
    expect((await save(user, 'not-an-id')).statusCode).toBe(500);
    expect((await User.findById(user._id)).savedProducts).toHaveLength(0);
  });

  test('hides the reason when they cannot be read or removed', async () => {
    muteErrors();
    await User.updateOne({ _id: user._id }, { savedProducts: [cola._id] });
    jest.spyOn(User.prototype, 'save').mockRejectedValue(new Error('detail'));
    const removed = await as(user).delete(`/products/save/${cola._id}`);
    expect(removed.statusCode).toBe(500);
    expect(removed.body).toEqual({ success: false, message: 'Error removing product' });
    expect((await User.findById(user._id)).savedProducts).toHaveLength(1);

    const query = jest.spyOn(User, 'findById').mockResolvedValueOnce(user);
    query.mockReturnValueOnce({ populate: async () => { throw new Error('detail'); } });
    const read = await as(user).get('/products/saved');
    expect(read.statusCode).toBe(500);
    expect(read.body).toEqual({ success: false, message: 'Error fetching saved products' });
  });
});

describe('reading one product', () => {
  test.each([
    ['', 'Error fetching product'],
    ['prices/', 'Error fetching prices'],
  ])('/products/%s hides the reason when the database fails', async (path, message) => {
    muteErrors();
    jest.spyOn(Product, 'findOne').mockRejectedValue(new Error('detail'));
    const res = await as(user).get(`/products/${path}${cola.barcode}`);
    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ success: false, message });
  });
});
