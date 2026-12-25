import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import scanService from '../services/scanService';
import productService, { getOnlinePrices } from '../services/productService';
import { lookUpOpenFacts } from '../services/openFacts';
import { fetchCoupons, fetchPriceComparison } from '../services/priceService';
import { RETAILERS } from '../utils/constants';

const answer = (body, status = 200) => {
  const fetch = vi.fn(async () => ({
    ok: status < 400,
    status,
    json: async () => {
      if (body === undefined) throw new SyntaxError('Unexpected token <');
      return body;
    },
  }));
  vi.stubGlobal('fetch', fetch);
  return fetch;
};
const offline = () => vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('Failed to fetch'); }));
// Answers never, but stops when it is told to, as fetch does
const silent = () =>
  vi.stubGlobal('fetch', vi.fn((_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
  })));

beforeEach(() => {
  localStorage.setItem('token', 't-1');
  for (const method of ['log', 'error']) vi.spyOn(console, method).mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const CALLS = [
  ['recordScan', () => scanService.recordScan('12345678', 'Tea', []), 'Failed to record scan'],
  ['getScanHistory', () => scanService.getScanHistory(), 'Failed to get scan history'],
  ['getProductByBarcode', () => productService.getProductByBarcode('12345678'), 'Failed to get product'],
  ['searchProducts', () => productService.searchProducts('tea'), 'Search failed'],
  ['getOnlinePrices', () => getOnlinePrices('12345678'), 'Failed to fetch prices'],
];

describe.each(CALLS)('%s', (_name, call, fallback) => {
  test('needs a token and sends it', async () => {
    const fetch = answer({ data: { product: { name: 'Tea' } } });
    await call();
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer t-1');
    localStorage.clear();
    await expect(call()).rejects.toThrow('No token found');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test('passes on the reason of a refusal, or a plain one', async () => {
    answer({ message: 'Because' }, 400);
    await expect(call()).rejects.toThrow('Because');
    answer({}, 400);
    await expect(call()).rejects.toThrow(fallback);
  });

  test('explains being offline and waiting too long', async () => {
    offline();
    await expect(call()).rejects.toThrow(/network error|unable to connect/i);
    vi.useFakeTimers();
    silent();
    const result = expect(call()).rejects.toThrow(/time(d )?out/i);
    await vi.advanceTimersByTimeAsync(30000);
    await result;
  });
});

describe('recordScan', () => {
  test('cleans what it sends and gives back the answer', async () => {
    const fetch = answer({ data: { scansRemaining: 3 } });
    expect(await scanService.recordScan(' 1234-5678 ', "Ben & Jerry's\n", [])).toEqual({ scansRemaining: 3 });
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ barcode: '12345678', productName: "Ben & Jerry's", prices: [] });
  });

  test.each([
    ['', 'Tea', 'Invalid barcode'],
    [12345678, 'Tea', 'Invalid barcode'],
    ['12345678', '  ', 'Invalid product name'],
  ])('refuses %j and %j without asking the server', async (barcode, name, message) => {
    const fetch = answer({});
    await expect(scanService.recordScan(barcode, name)).rejects.toThrow(message);
    expect(fetch).not.toHaveBeenCalled();
  });

  test('says when the phone itself is offline, and when the reason is unknown', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error(''); }));
    await expect(scanService.getScanHistory()).rejects.toThrow('An unexpected error occurred');
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await expect(scanService.getScanHistory()).rejects.toThrow('No internet connection');
  });
});

describe('answers that are not JSON or not complete', () => {
  test.each([
    [() => productService.getProductByBarcode('1'), 400, 'Failed to get product'],
    [() => productService.getProductByBarcode('1'), 502, 'Server error. Please try again later.'],
    [() => productService.searchProducts('x'), 400, 'Search failed'],
    [() => productService.searchProducts('x'), 502, 'Server error. Please try again later.'],
    [() => productService.searchProducts('x'), 401, 'Session expired'],
    [() => getOnlinePrices('1'), 502, 'Failed to fetch prices'],
  ])('%s with %i', async (call, status, message) => {
    answer(undefined, status);
    await expect(call()).rejects.toThrow(message);
  });

  test('a used-up plan keeps the reason the server gave', async () => {
    answer({ message: 'No scans remaining. Please upgrade your plan.' }, 403);
    await expect(productService.getProductByBarcode('1')).rejects.toThrow('No scans remaining');
  });

  test('a product answer without a product is an error, a search without results is not', async () => {
    answer({ success: true });
    await expect(productService.getProductByBarcode('1')).rejects.toThrow('Product data not found');
    expect(await productService.searchProducts('x')).toEqual([]);
  });

  test('an old answer with the product at the top still works', async () => {
    answer({ product: { name: 'Tea', description: 'leaves' } });
    expect(await productService.getProductByBarcode('1')).toMatchObject({ name: 'Tea', rating: 0, ingredients_text: 'leaves' });
  });

  test('a product without any text has empty details', async () => {
    answer({ product: { name: 'Tea' } });
    expect((await productService.getProductByBarcode('1')).ingredients_text).toBe('');
  });
});

test('special characters stay inside the address they belong to', async () => {
  const fetch = answer({ data: [{ name: 'Tea' }] });
  expect(await productService.searchProducts('a&b=c')).toEqual([{ name: 'Tea' }]);
  expect(fetch.mock.calls[0][0]).toMatch(/search\?q=a%26b%3Dc$/);
  await getOnlinePrices('../x');
  expect(fetch.mock.calls[1][0]).toMatch(/prices\/\.\.%2Fx$/);
});

test('the open database gets 12 seconds', async () => {
  vi.useFakeTimers();
  silent();
  const result = expect(lookUpOpenFacts('12345678')).rejects.toThrow('took too long');
  await vi.advanceTimersByTimeAsync(12000);
  await result;
});

describe('sample prices', () => {
  const wait = async (promise) => {
    await vi.runAllTimersAsync();
    return promise;
  };
  beforeEach(() => vi.useFakeTimers());

  test('are marked as made up, sorted, and add up', async () => {
    const data = await wait(fetchPriceComparison('Tea', 'Leaf'));
    expect(data.sampleData).toBe(true);
    expect(data.retailers.map(({ name }) => name).sort()).toEqual([...RETAILERS].sort());
    const prices = data.retailers.map(({ price }) => Number(price));
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(Number(data.lowestPrice)).toBe(prices[0]);
    expect(Number(data.highestPrice)).toBe(prices.at(-1));
    expect(Number(data.averagePrice)).toBeGreaterThanOrEqual(prices[0]);
    expect(Number(data.averagePrice)).toBeLessThanOrEqual(prices.at(-1));
  });

  test.each([[0, 'Limited Stock'], [0.99, 'In Stock']])('with chance %d the stock is "%s"', async (chance, stock) => {
    vi.spyOn(Math, 'random').mockReturnValue(chance);
    const data = await wait(fetchPriceComparison('Tea', 'Leaf'));
    expect(data.retailers.every(({ availability }) => availability === stock)).toBe(true);
  });

  test('coupons belong to the shop that was asked for, or to several', async () => {
    const forTarget = await wait(fetchCoupons('Tea', 'Leaf', 'Target'));
    expect(forTarget.map(({ retailer }) => retailer)).toEqual(['Target', 'Target', 'Target']);
    expect(new Set((await wait(fetchCoupons('Tea', 'Leaf'))).map(({ retailer }) => retailer)).size).toBe(3);
  });

  test('a coupon for a fixed amount has a minimum purchase', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.6); // the fourth of the six kinds
    const [coupon] = await wait(fetchCoupons('Tea', 'Leaf'));
    expect(coupon).toMatchObject({ type: 'fixed', minimumPurchase: 100 });
    expect(coupon.expiresIn).toBeGreaterThanOrEqual(1);
  });
});
