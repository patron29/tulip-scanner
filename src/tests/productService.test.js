import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { fetchProductFromAPI } from '../services/productService';

const mockFetch = (response, { ok = true, status = 200 } = {}) => {
  globalThis.fetch = vi.fn().mockResolvedValue({
    ok,
    status,
    json: async () => response,
  });
};

describe('fetchProductFromAPI', () => {
  beforeEach(() => {
    localStorage.setItem('token', 'test-token');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('asks the open database, not our API, when there is no account', async () => {
    localStorage.removeItem('token');
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ status: 1, product: { product_name: 'Jam', ingredients_text: 'fruit' } }) })));
    expect((await fetchProductFromAPI('0123456789012')).name).toBe('Jam');
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][0]).toContain('https://world.openfoodfacts.org/');
  });

  test('normalizes a successful product response', async () => {
    mockFetch({
      success: true,
      data: {
        product: {
          name: 'Test Product',
          brand: 'Test Brand',
          averageRating: 4.2,
          ingredients: 'water,  sugar\nsalt',
          imageUrl: 'https://cdn.example.com/p.jpg',
        },
        scansRemaining: 4,
        scansThisMonth: 1,
      },
    });

    const product = await fetchProductFromAPI('0123456789012');
    expect(product.rating).toBe(4.2);
    expect(product.ingredients_text).toBe('water, sugar salt');
    expect(product.imageUrl).toBe('https://cdn.example.com/p.jpg');
    expect(product._scanInfo).toEqual({ scansRemaining: 4, scansThisMonth: 1 });
  });

  test('rejects unsafe image URLs from a poisoned response', async () => {
    mockFetch({
      data: {
        product: { name: 'P', brand: 'B', imageUrl: 'javascript:alert(1)' },
      },
    });

    const product = await fetchProductFromAPI('0123456789012');
    expect(product.imageUrl).toBeNull();
  });

  test('does not HTML-encode product text (React escapes at render)', async () => {
    mockFetch({
      data: {
        product: { name: "Ben & Jerry's", brand: 'B', ingredients: 'milk & cream' },
      },
    });

    const product = await fetchProductFromAPI('0123456789012');
    expect(product.ingredients_text).toBe('milk & cream');
    expect(product.ingredients_text).not.toContain('&amp;');
  });

  test('maps 404 to a friendly error', async () => {
    mockFetch({ message: 'nope' }, { ok: false, status: 404 });
    await expect(fetchProductFromAPI('0123456789012')).rejects.toThrow('Product not found');
  });

  test('maps 401 to a session-expired error', async () => {
    mockFetch({ message: 'unauthorized' }, { ok: false, status: 401 });
    await expect(fetchProductFromAPI('0123456789012')).rejects.toThrow(/session expired/i);
  });

  test('maps network failure to a friendly error', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Failed to fetch'));
    await expect(fetchProductFromAPI('0123456789012')).rejects.toThrow(/network error/i);
  });
});
