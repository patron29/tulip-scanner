const request = require('supertest');
const { app, muteErrors } = require('./helpers');

// No database here on purpose: this route has to work without one.
const CEREAL = {
  fdcId: 9, gtinUpc: '00016000322622', description: 'Cheerios Cereal', brandOwner: 'GENERAL MILLS', foodCategory: 'Cereal', ingredients: 'Whole grain oats',
  publishedDate: '2026-09-24', foodNutrients: [{ nutrientId: 1008, value: 357 }, { nutrientId: 1093, value: 500 }, { nutrientId: 1004 }],
};
const usda = (answer) => jest.spyOn(globalThis, 'fetch').mockImplementation(async () => answer);
const found = (...foods) => ({ ok: true, status: 200, json: async () => ({ foods }) });

beforeEach(() => { process.env.FDC_API_KEY = 'test-key'; });
afterEach(() => {
  delete process.env.FDC_API_KEY;
  jest.restoreAllMocks();
});

test('gives the newest entry with that barcode, and keeps the key out of the address', async () => {
  usda(found({ ...CEREAL, gtinUpc: '00016000322999', publishedDate: '2027-01-01' }, { ...CEREAL, publishedDate: '2020-01-01', description: 'Old' }, CEREAL));
  const res = await request(app).get('/api/foods/016000322622');
  expect(res.statusCode).toBe(200);
  expect(res.body.data).toEqual({
    id: 9, name: 'Cheerios Cereal', brand: 'GENERAL MILLS', category: 'Cereal', ingredients: 'Whole grain oats',
    nutrition: [{ name: 'Calories', value: 357, unit: 'kcal' }, { name: 'Sodium', value: 500, unit: 'mg' }],
  });
  expect(res.headers['cache-control']).toContain('s-maxage');
  const [url, options] = fetch.mock.calls[0];
  expect(decodeURIComponent(url)).toContain('gtinUpc:(00016000322622 016000322622)');
  expect(url).not.toContain('test-key');
  expect(options.headers['X-Api-Key']).toBe('test-key');
});

test('an entry with little in it still has the usual shape', async () => {
  usda(found({ fdcId: 1, gtinUpc: '016000322622' }));
  const res = await request(app).get('/api/foods/016000322622');
  expect(res.body.data).toEqual({ id: 1, name: '', brand: '', category: '', ingredients: '', nutrition: [] });
});

test.each([['none', { ok: true, status: 200, json: async () => ({}) }], ['another barcode', found({ ...CEREAL, gtinUpc: undefined })]])('answers 404 for %s', async (_name, answer) => {
  usda(answer);
  expect((await request(app).get('/api/foods/016000322622')).statusCode).toBe(404);
});

test('asks nobody without a key or with something that is not a barcode', async () => {
  usda(found(CEREAL));
  expect((await request(app).get('/api/foods/0160003226abc')).statusCode).toBe(400);
  delete process.env.FDC_API_KEY;
  expect((await request(app).get('/api/foods/016000322622')).statusCode).toBe(404);
  expect(fetch).not.toHaveBeenCalled();
});

test('a refusal by the USDA is a 502 that says nothing about the inside', async () => {
  muteErrors();
  usda({ ok: false, status: 429 });
  const res = await request(app).get('/api/foods/016000322622');
  expect(res.statusCode).toBe(502);
  expect(res.body).toEqual({ success: false, message: 'The food database is not answering.' });
});

test('one address cannot use up the questions of everybody', async () => {
  usda(found(CEREAL));
  const codes = [];
  for (let i = 0; i < 21; i += 1) codes.push((await request(app).get('/api/foods/016000322622')).statusCode);
  expect(codes).toContain(429);
});
