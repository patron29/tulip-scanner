import { describe, test, expect } from 'vitest';
import { applyCouponToPrice, getScoreColor, detectProductCategory } from '../utils/helpers';

describe('applyCouponToPrice', () => {
  test('applies percentage discounts with 2-decimal rounding', () => {
    expect(applyCouponToPrice('100.00', { type: 'percentage', value: 20 })).toBe('80.00');
    expect(applyCouponToPrice('19.99', { type: 'percentage', value: 10 })).toBe('17.99');
  });

  test('applies fixed discounts', () => {
    expect(applyCouponToPrice('50.00', { type: 'fixed', value: 5 })).toBe('45.00');
  });

  test('never returns a negative price', () => {
    expect(applyCouponToPrice('3.00', { type: 'fixed', value: 10 })).toBe('0.00');
  });

  test('returns input unchanged for invalid prices', () => {
    expect(applyCouponToPrice('abc', { type: 'fixed', value: 5 })).toBe('abc');
    expect(applyCouponToPrice(-5, { type: 'fixed', value: 5 })).toBe(-5);
  });

  test('unknown coupon types leave the price unchanged (formatted)', () => {
    expect(applyCouponToPrice('25.50', { type: 'freeship', value: 0 })).toBe('25.50');
  });
});

describe('getScoreColor', () => {
  test('maps score bands to colors', () => {
    expect(getScoreColor(85)).toBe('bg-green-500');
    expect(getScoreColor(70)).toBe('bg-yellow-500');
    expect(getScoreColor(30)).toBe('bg-red-500');
  });
});

describe('detectProductCategory', () => {
  test('categorizes by product name and brand keywords', () => {
    expect(detectProductCategory('MacBook Pro', 'Apple')).toBe('electronics');
    expect(detectProductCategory('Running shoe', 'Nike')).toBe('clothing');
    expect(detectProductCategory('Instant pot', 'Acme')).toBe('home');
    expect(detectProductCategory('Yoga mat', 'Acme')).toBe('sports');
    expect(detectProductCategory('Mystery item', 'Acme')).toBe('general');
  });
});
