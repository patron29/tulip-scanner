import { describe, test, expect, vi, afterEach } from 'vitest';
import { ValidationRules } from '../utils/validation';

describe('ValidationRules.validateBarcode', () => {
  test('accepts a valid EAN-13 barcode', () => {
    const result = ValidationRules.validateBarcode('0123456789012');
    expect(result.isValid).toBe(true);
    expect(result.cleanValue).toBe('0123456789012');
  });

  test('strips non-digits before validating', () => {
    const result = ValidationRules.validateBarcode('012-345 6789012');
    expect(result.isValid).toBe(true);
    expect(result.cleanValue).toBe('0123456789012');
  });

  test('rejects empty and too-short barcodes', () => {
    expect(ValidationRules.validateBarcode('').isValid).toBe(false);
    expect(ValidationRules.validateBarcode('1234567').isValid).toBe(false);
  });

  test('rejects barcodes longer than 20 digits', () => {
    expect(ValidationRules.validateBarcode('1'.repeat(21)).isValid).toBe(false);
  });

  test('rejects non-string input', () => {
    expect(ValidationRules.validateBarcode(12345678).isValid).toBe(false);
  });
});

describe('ValidationRules.validateEmail', () => {
  test('accepts a normal email and lowercases it', () => {
    const result = ValidationRules.validateEmail('User@Example.COM');
    expect(result.isValid).toBe(true);
    expect(result.cleanValue).toBe('user@example.com');
  });

  test('rejects malformed emails', () => {
    for (const bad of ['', 'no-at-sign', 'a@b', 'a b@c.com']) {
      expect(ValidationRules.validateEmail(bad).isValid).toBe(false);
    }
  });

  test('rejects emails containing dangerous characters', () => {
    expect(ValidationRules.validateEmail('a"b@example.com').isValid).toBe(false);
    expect(ValidationRules.validateEmail("a'<b>@example.com").isValid).toBe(false);
  });

  test('rejects emails over 100 characters', () => {
    const long = `${'a'.repeat(95)}@example.com`;
    expect(ValidationRules.validateEmail(long).isValid).toBe(false);
  });
});

describe('ValidationRules.validatePassword', () => {
  test('accepts a compliant password', () => {
    const result = ValidationRules.validatePassword('Str0ng!pass');
    expect(result.isValid).toBe(true);
  });

  test.each([
    ['short', 'Ab1!'],
    ['no uppercase', 'weak1pass!'],
    ['no lowercase', 'WEAK1PASS!'],
    ['no number', 'WeakPass!!'],
    ['no special char', 'WeakPass11'],
  ])('rejects password with %s', (_label, password) => {
    expect(ValidationRules.validatePassword(password).isValid).toBe(false);
  });

  test('reports strength levels', () => {
    expect(ValidationRules.validatePassword('Aa1!Aa1!Aa1!Aa1!').strength).toBe('strong');
    expect(ValidationRules.validatePassword('password').strength).toBe('weak');
  });
});

describe('ValidationRules.validatePrice', () => {
  test('accepts valid prices and normalizes precision', () => {
    expect(ValidationRules.validatePrice('19.99')).toMatchObject({ isValid: true, cleanValue: 19.99 });
    expect(ValidationRules.validatePrice(0).isValid).toBe(true);
  });

  test('rejects negatives, NaN, and >2 decimal places', () => {
    expect(ValidationRules.validatePrice(-1).isValid).toBe(false);
    expect(ValidationRules.validatePrice('abc').isValid).toBe(false);
    expect(ValidationRules.validatePrice('1.999').isValid).toBe(false);
    expect(ValidationRules.validatePrice(1000000).isValid).toBe(false);
  });
});

describe('ValidationRules.validateCouponCode', () => {
  test('accepts and uppercases valid codes', () => {
    const result = ValidationRules.validateCouponCode('save20');
    expect(result.isValid).toBe(true);
    expect(result.cleanValue).toBe('SAVE20');
  });

  test('rejects codes with symbols or wrong length', () => {
    expect(ValidationRules.validateCouponCode('ab').isValid).toBe(false);
    expect(ValidationRules.validateCouponCode('SAVE 20%').isValid).toBe(false);
  });
});

describe('ValidationRules.checkRateLimit', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test('allows attempts under the limit and blocks past it', () => {
    for (let i = 0; i < 3; i++) {
      expect(ValidationRules.checkRateLimit('test-action', 3, 60000).allowed).toBe(true);
    }
    const blocked = ValidationRules.checkRateLimit('test-action', 3, 60000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.resetTime).toBeInstanceOf(Date);
  });

  test('resets after the window passes', () => {
    vi.useFakeTimers();
    for (let i = 0; i < 3; i++) {
      ValidationRules.checkRateLimit('windowed', 3, 60000);
    }
    expect(ValidationRules.checkRateLimit('windowed', 3, 60000).allowed).toBe(false);

    // Block lasts 2x the window; advance past it
    vi.advanceTimersByTime(60000 * 2 + 1000);
    expect(ValidationRules.checkRateLimit('windowed', 3, 60000).allowed).toBe(true);
  });

  test('recovers from corrupted localStorage data', () => {
    localStorage.setItem('rateLimit_corrupt', 'not-json{{{');
    expect(ValidationRules.checkRateLimit('corrupt', 3, 60000).allowed).toBe(true);
  });
});
