import { expect, it } from 'vitest';
import vercel from '../../vercel.json';

it('sends the security headers with every page', () => {
  expect(vercel.headers).toHaveLength(1);
  expect(vercel.headers[0].source).toBe('/(.*)');
  const headers = Object.fromEntries(vercel.headers[0].headers.map((h) => [h.key, h.value]));
  expect(headers).toMatchObject({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  const csp = headers['Content-Security-Policy'];
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("script-src 'self'");
  expect(csp).not.toMatch(/script-src[^;]*unsafe/);
  // The scanner needs the camera, and every database it asks must stay reachable.
  expect(headers['Permissions-Policy']).toContain('camera=(self)');
  for (const site of ['world.openfoodfacts.org', 'world.openbeautyfacts.org', 'world.openpetfoodfacts.org', 'world.openproductsfacts.org', 'api.fda.gov', 'api.ods.od.nih.gov']) {
    expect(csp.match(/connect-src[^;]*/)[0]).toContain(`https://${site}`);
  }
});
