import { afterEach, describe, expect, test, vi } from 'vitest';
import { lookUpLabels } from '../services/officialLabels';
import { fetchProductFromAPI } from '../services/productService';

const FDA_LABEL = {
  set_id: 'abc', active_ingredient: ['Active ingredient (in each tablet) Ibuprofen 200 mg'], inactive_ingredient: ['Inactive ingredients corn starch, sucrose'],
  openfda: { brand_name: ['ADVIL'], manufacturer_name: ['Haleon'], upc: ['0305730150200'] },
};
const NIH_HITS = {
  hits: [
    { _id: '1', _source: { offMarket: 1, entryDate: '2025-01-01' } },
    { _id: '2', _source: { offMarket: 0, entryDate: '2018-01-01' } },
    { _id: '3', _source: { offMarket: 0, entryDate: '2020-01-01' } },
  ],
};
const NIH_LABEL = {
  id: 3, fullName: 'CoQ10 200 mg', brandName: 'Nature Made', upcSku: '0 31604 02616 5', servingSizes: [{ minQuantity: 1, unit: 'Softgel(s)' }],
  ingredientRows: [{ name: 'Coenzyme Q10', quantity: [{ quantity: 200, unit: 'mg' }] }, { name: 'Proprietary blend', quantity: [] }],
  otheringredients: { ingredients: [{ name: 'Gelatin' }, { name: 'Glycerin' }] },
};
const USDA_FOOD = { id: 9, name: 'Cheerios Cereal', brand: 'General Mills', category: 'Cereal', ingredients: 'Whole grain oats', nutrition: [{ name: 'Fat', value: 7.14, unit: 'g' }] };

// Each address part with its answer; anything else is a 404, an Error is a lost connection.
const answers = (known) =>
  vi.stubGlobal('fetch', vi.fn(async (url) => {
    const body = Object.entries(known).find(([part]) => url.includes(part))?.[1];
    if (body instanceof Error) throw body;
    return { ok: Boolean(body), status: body ? 200 : 404, json: async () => body ?? {} };
  }));
const asked = () => fetch.mock.calls.map(([url]) => url);

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('medicine and care, from the FDA', () => {
  test('gives both kinds of ingredients without the headings of the label', async () => {
    answers({ 'api.fda.gov': { results: [FDA_LABEL] } });
    expect(await lookUpLabels('305730150200')).toMatchObject({
      barcode: '305730150200', name: 'ADVIL', brand: 'Haleon', ingredients_text: 'Active: Ibuprofen 200 mg Inactive: corn starch, sucrose',
      source: { name: 'DailyMed', kind: 'medicine', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=abc' },
    });
    expect(asked().find((url) => url.includes('fda'))).toContain('openfda.upc:"0305730150200"');
  });

  test('says nothing when different products share the barcode', async () => {
    answers({ 'api.fda.gov': { results: [FDA_LABEL, { ...FDA_LABEL, openfda: { brand_name: ['Nicotine'] } }] } });
    expect(await lookUpLabels('012345678905')).toBeNull();
  });

  test('says nothing when the label lists no ingredients', async () => {
    answers({ 'api.fda.gov': { results: [{ openfda: { brand_name: ['X'] } }] } });
    expect(await lookUpLabels('012345678905')).toBeNull();
  });
});

describe('supplements, from the NIH', () => {
  test('uses the newest entry still sold, with amounts for one serving', async () => {
    answers({ 'search-filter': NIH_HITS, '/label/3': NIH_LABEL });
    expect(await lookUpLabels('031604026165')).toMatchObject({
      name: 'CoQ10 200 mg', brand: 'Nature Made', source: { kind: 'supplement' },
      ingredients_text: 'In one serving (1 Softgel(s)): Coenzyme Q10 200 mg, Proprietary blend. Other ingredients: Gelatin, Glycerin.',
    });
  });

  test('drops an entry that has the digits somewhere else than in its barcode', async () => {
    answers({ 'search-filter': NIH_HITS, '/label/3': { ...NIH_LABEL, upcSku: '1 11111 11111 1' } });
    expect(await lookUpLabels('031604026165')).toBeNull();
  });

  test('says nothing when the entry lists no ingredients', async () => {
    answers({ 'search-filter': NIH_HITS, '/label/3': { id: 3, upcSku: '031604026165' } });
    expect(await lookUpLabels('031604026165')).toBeNull();
  });
});

test('packaged food comes from the USDA through our own API, and one lost source does not matter', async () => {
  answers({ '/api/foods/': { success: true, data: USDA_FOOD }, 'api.fda.gov': new TypeError('down') });
  expect(await lookUpLabels('016000322622')).toMatchObject({
    name: 'Cheerios Cereal', ingredients_text: 'Whole grain oats', nutrition: USDA_FOOD.nutrition, allergens: [], source: { name: 'USDA FoodData Central', kind: 'food' },
  });
});

describe('entries with holes in them', () => {
  test('one kind of ingredients is enough, and a missing maker is said to be unknown', async () => {
    const label = { set_id: 'x', openfda: { brand_name: ['Balm'] } };
    answers({ 'api.fda.gov': { results: [{ ...label, active_ingredient: ['Active ingredients Purpose Zinc oxide'] }] } });
    expect(await lookUpLabels('12345678')).toMatchObject({ brand: 'Unknown Brand', ingredients_text: 'Active: Zinc oxide' });
    answers({ 'api.fda.gov': { results: [{ ...label, inactive_ingredient: ['Inactive ingredients: water'] }] } });
    expect((await lookUpLabels('12345678')).ingredients_text).toBe('Inactive: water');
  });

  test('a supplement without a serving size or with one kind of ingredients', async () => {
    const hits = { hits: [{ _id: '3' }, { _id: '4' }] };
    answers({ 'search-filter': hits, '/label/3': { id: 3, upcSku: '12345678', ingredientRows: NIH_LABEL.ingredientRows } });
    expect(await lookUpLabels('12345678')).toMatchObject({ name: 'Unknown Product', ingredients_text: 'In one serving: Coenzyme Q10 200 mg, Proprietary blend.' });
    answers({ 'search-filter': hits, '/label/3': { id: 3, upcSku: '12345678', otheringredients: NIH_LABEL.otheringredients } });
    expect((await lookUpLabels('12345678')).ingredients_text).toBe('Other ingredients: Gelatin, Glycerin.');
  });

  test('a supplement whose label cannot be opened, and a food nothing is known about', async () => {
    answers({ 'search-filter': NIH_HITS, '/api/foods/': { data: { id: 1, name: 'Mystery' } } });
    expect(await lookUpLabels('031604026165')).toBeNull();
  });

  test('a food with ingredients only', async () => {
    answers({ '/api/foods/': { data: { id: 1, ingredients: 'Oats' } } });
    expect(await lookUpLabels('12345678')).toMatchObject({ name: 'Unknown Product', brand: 'Unknown Brand', nutrition: [] });
  });
});

describe('when they are asked', () => {
  const open = (product) => ({ status: 1, product });

  test('not when Open Food Facts says what is in it', async () => {
    answers({ openfoodfacts: open({ product_name: 'Jam', ingredients_text: 'fruit' }) });
    await fetchProductFromAPI('12345678');
    expect(asked()).toHaveLength(1);
  });

  test('when Open Food Facts only knows a name, which is kept if nobody knows more', async () => {
    answers({ openfoodfacts: open({ product_name: 'Advil' }), 'api.fda.gov': { results: [FDA_LABEL] } });
    expect((await fetchProductFromAPI('305730150200')).source.name).toBe('DailyMed');
    answers({ openfoodfacts: open({ product_name: 'Advil' }) });
    expect((await fetchProductFromAPI('305730150200')).name).toBe('Advil');
  });

  test('and win for medicine, with the photo credited to the volunteers who took it', async () => {
    const entry = { product_name: 'Advice 24 tablet shelf', ingredients_text: 'read carton', product_type: 'beauty', image_front_url: 'https://images.example/a.jpg' };
    answers({ openfoodfacts: open(entry), 'api.fda.gov': { results: [FDA_LABEL] } });
    expect(await fetchProductFromAPI('305730150200')).toMatchObject({
      name: 'ADVIL', imageUrl: 'https://images.example/a.jpg', source: { name: 'DailyMed' }, photoSource: { name: 'Open Beauty Facts' },
    });
    answers({ openfoodfacts: open(entry) });
    expect((await fetchProductFromAPI('305730150200')).source.name).toBe('Open Beauty Facts');
  });

  test('when Open Food Facts is away; its problem is told if nobody knows the product', async () => {
    answers({ openfoodfacts: new TypeError('down'), 'api.fda.gov': { results: [FDA_LABEL] } });
    expect((await fetchProductFromAPI('305730150200')).name).toBe('ADVIL');
    answers({ openfoodfacts: new TypeError('down') });
    await expect(fetchProductFromAPI('305730150200')).rejects.toThrow(/internet connection/);
  });

  test('with an account too: for an unknown product, and over a volunteer entry the API kept', async () => {
    localStorage.setItem('token', 't');
    answers({ 'api.fda.gov': { results: [FDA_LABEL] } });
    expect((await fetchProductFromAPI('305730150200')).name).toBe('ADVIL');
    answers({ 'api.fda.gov': { results: [FDA_LABEL] }, '/products/scan/': { data: { product: { name: 'Advil 24', barcode: '1' }, scansRemaining: 4 } } });
    expect(await fetchProductFromAPI('305730150200')).toMatchObject({ name: 'ADVIL', ingredients_text: expect.stringContaining('Ibuprofen'), _scanInfo: { scansRemaining: 4 } });
  });
});
