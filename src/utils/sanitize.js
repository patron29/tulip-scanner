// Input sanitization utilities

// Sanitize string to prevent XSS - properly escapes HTML entities
// Also handles unicode escape sequences that could bypass basic checks
export const sanitizeString = (str) => {
  if (typeof str !== 'string') return '';

  // First, normalize unicode escape sequences to their actual characters
  // This prevents \u003c from bypassing < detection
  let normalized = str;
  try {
    // Decode any encoded unicode sequences
    normalized = str.replace(/\\u([0-9a-fA-F]{4})/g, (_, code) =>
      String.fromCharCode(parseInt(code, 16))
    );
  } catch {
    // If decoding fails, use original string
    normalized = str;
  }

  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
    '/': '&#x2F;',
    '`': '&#x60;',
    '=': '&#x3D;',
    '\x00': '', // Remove null bytes
    '\n': ' ',  // Replace newlines with spaces in single-line contexts
    '\r': ' '   // Replace carriage returns
  };

  return normalized
    // eslint-disable-next-line no-control-regex -- intentionally strips null bytes
    .replace(/[&<>"'`=/\x00\n\r]/g, (m) => map[m] || '')
    .trim();
};

// Normalize free text for display or API payloads WITHOUT HTML-escaping.
// React escapes markup at render time, so escaping here double-encodes
// ("Ben & Jerry's" would display as "Ben &amp; Jerry&#039;s"). This strips
// control characters, collapses whitespace, and caps length instead.
export const normalizeDisplayText = (str, maxLength = 500) => {
  if (typeof str !== 'string') return '';

  return (
    str
      // eslint-disable-next-line no-control-regex -- strips C0/C1 control chars incl. null bytes
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, maxLength)
  );
};

// Sanitize email
export const sanitizeEmail = (email) => {
  if (typeof email !== 'string') return '';

  return email
    .toLowerCase()
    .trim()
    .replace(/[^\w\s@.+-]/g, ''); // Only allow valid email characters
};

// Sanitize barcode (alphanumeric only)
export const sanitizeBarcode = (barcode) => {
  if (typeof barcode !== 'string') return '';

  return barcode
    .trim()
    .replace(/[^a-zA-Z0-9]/g, ''); // Only allow alphanumeric
};

// Escape HTML to prevent XSS
export const escapeHtml = (text) => {
  if (typeof text !== 'string') return '';

  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };

  return text.replace(/[&<>"']/g, (m) => map[m]);
};

// Return the URL only if it is a safe http(s) (or protocol-relative) URL,
// otherwise undefined. Prevents javascript:/data: URLs from a compromised or
// poisoned backend response reaching an href/src attribute.
export const safeUrl = (url) => {
  if (typeof url !== 'string' || !url.trim()) return undefined;
  const trimmed = url.trim();
  try {
    // Resolve against the current origin so relative URLs are allowed.
    const parsed = new URL(trimmed, window.location.origin);
    return ['http:', 'https:'].includes(parsed.protocol) ? trimmed : undefined;
  } catch {
    return undefined;
  }
};

export default {
  sanitizeString,
  normalizeDisplayText,
  sanitizeEmail,
  sanitizeBarcode,
  escapeHtml,
  safeUrl
};
