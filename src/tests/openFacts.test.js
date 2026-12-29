import { createRequire } from 'node:module';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { lookUpOpenFacts, toProduct } from '../services/openFacts';
import { fetchProductFromAPI } from '../services/productService';
import { retailerLinks } from '../utils/retailers';

const api = createRequire(import.meta.url)('../../server/utils/retailers.js');
const answer = (status, body) => vi.stubGlobal('fetch', vi.fn(async () => ({ ok: status < 400, status, json: async () => body })));
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('toProduct', () => {
  test('keeps what is known, in plain English', () => {
    const p = toProduct('1', {
      product_name: 'Nutella', brands: 'Ferrero, Nutella', categories_tags_en: ['Spreads', 'Chocolate spreads', 'fr:Pâtes', 'non-open-beauty-facts', 'Open-beauty-facts'],
      allergens_tags: ['en:milk', 'en:sesame-seeds'], traces_tags: ['en:milk', 'en:eggs'], nutriscore_grade: 'e',
      nutriments: { 'energy-kcal_100g': 539.4, fat_100g: 30.912, sugars_100g: 0, salt_100g: '', proteins_100g: -1 }, product_type: 'food',
    });
    expect(p).toMatchObject({ name: 'Nutella', brand: 'Ferrero', category: 'Chocolate spreads', allergens: ['milk', 'sesame seeds'], traces: ['eggs'], nutriScore: 'E' });
    expect(p.nutrition).toEqual([
      { name: 'Calories', unit: 'kcal', value: 539 },
      { name: 'Fat', unit: 'g', value: 30.91 },
      { name: 'Sugars', unit: 'g', value: 0 },
    ]);
  });

  test('an almost empty or hostile entry gives no facts instead of wrong ones', () => {
    const p = toProduct('1', { nutriscore_grade: 'not-applicable', image_front_url: 'javascript:alert(1)', nutriments: null, allergens_tags: 'x', product_type: 'beauty' });
    expect(p).toMatchObject({ name: 'Unknown Product', nutriScore: null, nutrition: [], allergens: [], imageUrl: null });
    expect(p.source).toEqual({ name: 'Open Beauty Facts', url: 'https://world.openbeautyfacts.org/product/1' });
  });
});

describe('looking up', () => {
  test.each([
    [404, {}, /don’t know this product/],
    [200, { status: 0 }, /don’t know this product/],
    [429, {}, /Too many lookups/],
    [503, {}, /not answering/],
  ])('answer %i is explained', async (status, body, message) => {
    answer(status, body);
    await expect(lookUpOpenFacts('12345678')).rejects.toThrow(message);
  });

  test('being offline is explained', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Load failed'); }));
    await expect(lookUpOpenFacts('12345678')).rejects.toThrow(/internet connection/);
  });

  test('with an account, a scan still works when the open database is down', async () => {
    localStorage.setItem('token', 't');
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (url.includes('openfoodfacts')) throw new TypeError('down');
      return { ok: true, status: 200, json: async () => ({ success: true, data: { product: { name: 'Jam', barcode: '1' }, scansRemaining: 4, scansThisMonth: 1 } }) };
    }));
    expect(await fetchProductFromAPI('12345678')).toMatchObject({ name: 'Jam', _scanInfo: { scansRemaining: 4 } });
  });
});

test.each([
  { name: 'Nutella', brand: 'Ferrero', barcode: '1' },
  { name: 'Nutella spread', brand: 'Nutella', barcode: '1' },
  { name: 'Unknown Product', brand: 'Unknown Brand', barcode: '123' },
])('shop links match the API for $name', (product) => {
  expect(retailerLinks(product)).toEqual(api.retailerLinks(product));
});
