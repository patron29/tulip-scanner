import { describe, test, expect } from 'vitest';
import {
  normalizeDisplayText,
  sanitizeEmail,
  sanitizeBarcode,
  safeUrl,
  escapeHtml,
} from '../utils/sanitize';

describe('normalizeDisplayText', () => {
  test('preserves punctuation that React will escape at render time', () => {
    expect(normalizeDisplayText("Ben & Jerry's <Chunky> Monkey")).toBe("Ben & Jerry's <Chunky> Monkey");
  });

  test('strips control characters and null bytes', () => {
    expect(normalizeDisplayText('abc\x00def\x07ghi')).toBe('abcdefghi');
  });

  test('collapses whitespace and newlines', () => {
    expect(normalizeDisplayText('  a \n\n b\t c  ')).toBe('a b c');
  });

  test('caps length', () => {
    expect(normalizeDisplayText('x'.repeat(600), 500)).toHaveLength(500);
  });

  test('returns empty string for non-strings', () => {
    expect(normalizeDisplayText(null)).toBe('');
    expect(normalizeDisplayText(42)).toBe('');
    expect(normalizeDisplayText(undefined)).toBe('');
  });
});

describe('sanitizeEmail', () => {
  test('lowercases, trims, and strips invalid characters', () => {
    expect(sanitizeEmail('  User+tag@Example.com<script>  ')).toBe('user+tag@example.comscript');
    expect(sanitizeEmail(123)).toBe('');
  });
});

describe('sanitizeBarcode', () => {
  test('keeps only alphanumerics', () => {
    expect(sanitizeBarcode(' 012-345_678 ')).toBe('012345678');
    expect(sanitizeBarcode(null)).toBe('');
  });
});

describe('safeUrl', () => {
  test('allows http(s) and relative URLs', () => {
    expect(safeUrl('https://example.com/p')).toBe('https://example.com/p');
    expect(safeUrl('http://example.com')).toBe('http://example.com');
    expect(safeUrl('/relative/path')).toBe('/relative/path');
  });

  test('blocks javascript:, data:, and garbage', () => {
    expect(safeUrl('javascript:alert(1)')).toBeUndefined();
    // eslint-disable-next-line no-script-url
    expect(safeUrl('JAVASCRIPT:alert(1)')).toBeUndefined();
    expect(safeUrl('data:text/html,<script>1</script>')).toBeUndefined();
    expect(safeUrl('')).toBeUndefined();
    expect(safeUrl(null)).toBeUndefined();
  });
});

describe('escapeHtml', () => {
  test('escapes markup-significant characters', () => {
    expect(escapeHtml('<b>&"\'</b>')).toBe('&lt;b&gt;&amp;&quot;&#039;&lt;/b&gt;');
  });
});
