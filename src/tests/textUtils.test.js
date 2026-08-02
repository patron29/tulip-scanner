import { describe, test, expect } from 'vitest';
import { truncateText, smartTruncate, formatProductName, truncateMiddle } from '../utils/textUtils';

describe('truncateText', () => {
  test('returns short text unchanged', () => {
    expect(truncateText('short', 10)).toBe('short');
  });

  test('truncates long text with suffix within maxLength', () => {
    const result = truncateText('a'.repeat(60), 50);
    expect(result).toHaveLength(50);
    expect(result.endsWith('...')).toBe(true);
  });

  test('handles null/empty input', () => {
    expect(truncateText(null)).toBe(null);
    expect(truncateText('')).toBe('');
  });
});

describe('smartTruncate', () => {
  test('breaks at word boundaries', () => {
    const result = smartTruncate('the quick brown fox jumps over the lazy dog', 20);
    expect(result.endsWith('...')).toBe(true);
    // No mid-word cut before the suffix
    expect(result).toBe('the quick brown...');
  });

  test('falls back to hard cut when there are no spaces', () => {
    const result = smartTruncate('a'.repeat(60), 20);
    expect(result).toBe('a'.repeat(17) + '...');
  });
});

describe('truncateMiddle', () => {
  test('keeps both ends of the string', () => {
    const result = truncateMiddle('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-END', 20);
    expect(result).toHaveLength(20);
    expect(result.startsWith('012')).toBe(true);
    expect(result.endsWith('END')).toBe(true);
  });
});

describe('formatProductName', () => {
  test('prepends brand when missing from name', () => {
    expect(formatProductName('Chunky Monkey', 'Ben & Jerry', 60)).toBe('Ben & Jerry Chunky Monkey');
  });

  test('does not duplicate brand already in the name', () => {
    expect(formatProductName('Apple MacBook Pro', 'Apple', 60)).toBe('Apple MacBook Pro');
  });

  test('handles missing name/brand', () => {
    expect(formatProductName('', 'Brand')).toBe('');
    expect(formatProductName('Solo Product', null, 60)).toBe('Solo Product');
  });
});
