import { describe, test, expect, vi, afterEach } from 'vitest';
import { getBasePrice, getShippingInfo } from '../utils/helpers';
import { escapeHtml, normalizeDisplayText, safeUrl, sanitizeBarcode, sanitizeEmail, sanitizeString } from '../utils/sanitize';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../utils/settings';
import { formatProductName, responsiveTruncate, truncateMiddle } from '../utils/textUtils';
import { checkFeatureAccess, getRemainingScans, TIER_FEATURES } from '../utils/tierConfig';
import { ValidationRules } from '../utils/validation';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.resetModules();
});

describe('sample price helpers', () => {
  test.each([
    ['electronics', 500, 2000],
    ['clothing', 20, 200],
    ['home', 50, 500],
    ['sports', 15, 200],
    ['general', 10, 500],
    ['something else', 10, 500],
  ])('%s cost between %i and %i', (category, lowest, highest) => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(getBasePrice(category)).toBe(lowest);
    vi.spyOn(Math, 'random').mockReturnValue(1);
    expect(getBasePrice(category)).toBe(highest);
  });

  test('shipping is free over 35 and at Amazon', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    expect(getShippingInfo('Target', 35.01)).toBe('Free Shipping');
    expect(getShippingInfo('Target', 35)).toBe('$10.00 shipping');
    expect(getShippingInfo('Amazon', 1)).toBe('Free Shipping');
  });
});

describe('cleaning text', () => {
  test('sanitizeString disarms markup, also when it is written as \\u003c', () => {
    expect(sanitizeString('<img src="x">')).toBe('&lt;img src&#x3D;&quot;x&quot;&gt;');
    expect(sanitizeString('\\u003cscript\\u003e')).toBe('&lt;script&gt;');
    expect(sanitizeString(' a\nb\r\x00c ')).toBe('a b c');
  });

  test('every cleaner gives empty text for something that is not text', () => {
    for (const clean of [sanitizeString, normalizeDisplayText, sanitizeEmail, sanitizeBarcode, escapeHtml]) {
      expect(clean(null)).toBe('');
      expect(clean({})).toBe('');
    }
  });

  test('ValidationRules.sanitizeInput removes what could run, and leaves other values alone', () => {
    expect(ValidationRules.sanitizeInput('javascript:alert(1)')).toBe('alert(1)');
    expect(ValidationRules.sanitizeInput('<b onclick=x>')).toBe('&lt;b x&gt;');
    expect(ValidationRules.sanitizeInput(5)).toBe(5);
    expect(ValidationRules.escapeHtml(`<a href='/'>`)).toBe('&lt;a href=&#x27;&#x2F;&#x27;&gt;');
    expect(ValidationRules.escapeHtml(undefined)).toBeUndefined();
  });

  test('safeUrl refuses an address that cannot be read', () => {
    expect(safeUrl('http://[')).toBeUndefined();
  });
});

describe('ValidationRules', () => {
  test.each([
    ['036000291452', false],
    ['4006381333931', true],
    ['4006381333932', false],
    ['', false],
    [4006381333931, false],
  ])('the check digit of %j: %s', (barcode, valid) => {
    expect(ValidationRules.validateUPCChecksum(barcode)).toBe(valid);
  });

  test('a barcode without any digit is refused for that too', () => {
    expect(ValidationRules.validateBarcode('abc').errors).toContain('Barcode must contain only numbers');
  });

  test.each([
    ['', 'Product name is required'],
    ['a', 'Product name is too short'],
    ['a'.repeat(201), 'Product name is too long'],
  ])('refuses a product name', (name, error) => {
    expect(ValidationRules.validateProductName(name).errors).toEqual([error]);
  });

  test('takes product names of 2 to 200 characters', () => {
    expect(ValidationRules.validateProductName('ab')).toMatchObject({ isValid: true, cleanValue: 'ab' });
    expect(ValidationRules.validateProductName('a'.repeat(200)).isValid).toBe(true);
  });

  test('a coupon code is required, and an unreadable price counts as 0', () => {
    expect(ValidationRules.validateCouponCode('')).toMatchObject({ isValid: false, cleanValue: '' });
    expect(ValidationRules.validatePrice('abc').cleanValue).toBe(0);
  });

  test.each([
    ['https://example.com/a', []],
    ['', ['URL is required']],
    ['nope', ['Invalid URL format']],
    ['ftp://example.com', ['URL must use HTTP or HTTPS protocol']],
    ['https://example.com/<SCRIPT>', ['URL contains potentially dangerous content']],
  ])('the address %j gives %j', (url, errors) => {
    expect(ValidationRules.validateURL(url)).toMatchObject({ isValid: errors.length === 0, errors });
  });

  test.each([
    ['', 'weak'],
    ['Password1!', 'medium'],
    ['aaaaaaaA1!', 'medium'],
    ['Tr1cky&Longer&Password', 'strong'],
  ])('the strength of %j is %s', (password, strength) => {
    expect(ValidationRules.validatePassword(password).strength).toBe(strength);
  });

  test('refuses an empty password and one over 50 characters', () => {
    expect(ValidationRules.validatePassword('').errors).toEqual(['Password is required']);
    expect(ValidationRules.validatePassword(`Aa1!${'x'.repeat(47)}`).errors).toEqual(['Password is too long']);
  });

  test('a block holds for twice the window, and can be cleared', () => {
    vi.useFakeTimers();
    const attempt = () => ValidationRules.checkRateLimit('scan', 2, 1000);
    expect(attempt().remainingAttempts).toBe(1);
    expect(attempt().remainingAttempts).toBe(0);
    expect(attempt().allowed).toBe(false);
    vi.advanceTimersByTime(1999); // the attempts are old by now, the block is not
    expect(attempt().allowed).toBe(false);
    localStorage.setItem('other', 'kept');
    ValidationRules.clearRateLimits();
    expect(attempt().allowed).toBe(true);
    expect(localStorage.getItem('other')).toBe('kept');
  });
});

describe('text on small and large screens', () => {
  test.each([[639, 3], [640, 5], [1023, 5], [1024, 7]])('at %i pixels wide, %i characters', (width, length) => {
    vi.stubGlobal('innerWidth', width);
    const text = responsiveTruncate('abcdefghijkl', { mobile: 3, tablet: 5, desktop: 7 });
    vi.unstubAllGlobals();
    expect(text).toHaveLength(length);
  });

  test('leaves empty and short text alone', () => {
    expect(responsiveTruncate('')).toBe('');
    expect(responsiveTruncate('short')).toBe('short');
    expect(truncateMiddle('short')).toBe('short');
    expect(formatProductName('Tea')).toBe('Tea');
  });
});

describe('plans', () => {
  test('an unknown or missing plan opens nothing', () => {
    expect(checkFeatureAccess('gold', 'hasCoupons')).toBe(false);
    expect(checkFeatureAccess(undefined, 'hasCoupons')).toBe(false);
    expect(checkFeatureAccess('basic', 'hasCoupons')).toBe(true);
    expect(checkFeatureAccess('free', 'hasCoupons')).toBe(false);
  });

  test('the scans that are left', () => {
    expect(getRemainingScans(null)).toBe(0);
    expect(getRemainingScans({ tier: 'premium', scansRemaining: 3 })).toBe('Unlimited');
    expect(getRemainingScans({ tier: 'free', scansRemaining: 3 })).toBe(3);
  });

  test('the number of scans a plan promises is the number it allows', () => {
    for (const { scansPerMonth, limitations } of Object.values(TIER_FEATURES)) {
      expect(scansPerMonth === 'Unlimited' ? Infinity : scansPerMonth).toBe(limitations.maxScans);
    }
  });
});

test('settings that cannot be read or written do not stop the app', () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new DOMException('blocked', 'SecurityError'); });
  expect(() => saveSettings(DEFAULT_SETTINGS)).not.toThrow();
  expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  expect(error).toHaveBeenCalledTimes(2);
});

describe('configuration', () => {
  const load = async (env) => {
    vi.resetModules();
    for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
    return { ...(await import('../utils/config')), ...(await import('../utils/logger')) };
  };

  test('uses the API of the same site unless another is named', async () => {
    expect((await load({ VITE_API_URL: '' })).config.apiUrl).toBe('/api');
    expect((await load({ VITE_API_URL: 'https://api.example.com' })).config.apiUrl).toBe('https://api.example.com');
  });

  test('without any setting it is development', async () => {
    expect((await load({ VITE_ENV: '', MODE: '' })).config).toMatchObject({ isDevelopment: true, isProduction: false });
  });

  test('in production only warnings and errors are written to the console', async () => {
    const spies = Object.fromEntries(['log', 'info', 'warn', 'error'].map((name) => [name, vi.spyOn(console, name).mockImplementation(() => {})]));
    const write = (logger) => ['log', 'info', 'debug', 'warn', 'error'].forEach((level) => logger[level](level));

    write((await load({ VITE_ENV: 'production' })).logger);
    expect(spies.log).not.toHaveBeenCalled();
    expect(spies.info).not.toHaveBeenCalled();
    expect(spies.warn).toHaveBeenCalledWith('warn');
    expect(spies.error).toHaveBeenCalledWith('error');

    write((await load({ VITE_ENV: 'development' })).logger);
    expect(spies.log.mock.calls).toEqual([['log'], ['[DEBUG]', 'debug']]);
    expect(spies.info).toHaveBeenCalledWith('info');
  });
});
