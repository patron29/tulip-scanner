# Security rules — tulip-scanner-app

Static SPA + service worker; the Tulip backend is NOT in this repo, so
client-side gates are UX hints and backend responses are authoritative.
There are no webhooks, cron jobs, redirects-with-next-params, or
repo-owned security headers here — do not invent them.

## Data access and privilege split

- Auth: JWT against the Tulip backend (`src/services/authService.js`,
  session in `src/contexts/AuthContext.jsx`). Token + user are stored
  in `localStorage` — a known limitation (README): readable by any XSS.
  The fix requires the backend to set an httpOnly/Secure/SameSite
  cookie; until then, minimize token exposure (no token in logs,
  URLs, or error copy).
- Tiers (free / basic / premium) gate features client-side via
  `src/utils/tierConfig.js`; treat backend `_scanInfo`/403s as
  authoritative. Scan rate limiting (`ValidationRules.checkRateLimit`)
  is `localStorage`-based and bypassable — UX hint only.
- Per-user state (saved products, scan results) must be cleared on
  logout/account switch — never leak across accounts.
- Social login is a deliberate disabled stub (`AuthContext.jsx`,
  SECURITY comment: the old version forged unverified identities). Do
  not re-enable without a real, server-verified OAuth flow.
- Dev proxy (`vite.config.js`) forwards `/api` to `VITE_API_PROXY_TARGET`
  (default `https://localhost:5001`) with `secure: false` — self-signed
  cert accepted in dev ONLY. Never ship that relaxation to production.

## No secrets in the repo

- Never commit secrets or real `.env` values. Local secret file `.env`
  is gitignored; `.env.example` carries names only.
- Known env names (from `.env.example` + README + `vite.config.js`):
  `VITE_API_URL`, `VITE_ENV`, `VITE_API_PROXY_TARGET`,
  `VITE_SSL_CERT` / `VITE_SSL_KEY`, `VITE_SOURCEMAP`.
- New env var: add the name (only) to `.env.example` and document it in
  `README.md` and `SKILLS.md` in the same change. Production sets
  `VITE_API_URL` to the real API origin at build time — never commit
  real API origins.
- Do not enable `VITE_SOURCEMAP=true` in committed config — production
  builds must not ship source.

## Deploy contract (host-owned, not repo config)

- The static host must provide: (1) SPA fallback rewriting unknown
  paths to `/index.html`; (2) the README's recommended security
  headers — CSP with `connect-src` pinned to the API origin, HSTS
  (`max-age=31536000; includeSubDomains`), `X-Content-Type-Options:
  nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `frame-ancestors 'none'`.
- `style-src 'unsafe-inline'` is currently required by injected
  component styles — verify before tightening. Never weaken these
  headers when touching the host config.
- Password reset is not implemented on the backend; the UI points users
  to support — do not build a client-only reset flow.

## PII care

- Saved products, scan history, and account data are user PII in
  `localStorage`. Never log tokens, passwords, or PII blobs; use
  `src/utils/logger.js` and keep `no-console` clean. Sanitize
  user/barcode input via `src/utils/sanitize.js` before render.
