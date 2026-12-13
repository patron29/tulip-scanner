# Security auditor — tulip-scanner-app

Audit a change or the whole repo against `.skills/rules/security-rules.md`.
Trigger on auth, session, token, dependency, PWA/proxy, or data-access
changes — or on demand for a full pass.

## Inputs

- Scope: a diff, a directory, or the full repo.
- `.env.example` var names (names only) and the `README.md` env table
  for purpose mapping.
- The auth/session files (`src/services/authService.js`,
  `src/contexts/AuthContext.jsx`), `src/utils/sanitize.js`, and
  `vite.config.js` (proxy/PWA/build).

## Checklist

### Data access — where to look: authService, AuthContext, tierConfig

- [ ] Client-side gates (tiers, rate-limit hints, remaining-scans) stay
  UX hints; backend `_scanInfo`/403s stay authoritative. No new
  client-only enforcement presented as security.
- [ ] Per-user `localStorage` state cleared on logout/account switch;
  no cross-account leakage.
- [ ] Token handling minimized: no new token reads/writes beyond the
  existing session flow; no token in logs, URLs, or error copy.

### Auth — where to look: AuthContext, authService

- [ ] Social login still a disabled stub; any re-enable ships only with
  a real, server-verified OAuth flow.
- [ ] No client-only password-reset flow added (backend has none; UI
  points to support).
- [ ] Dev proxy `secure: false` stays dev-only; production API origin
  comes from build-time `VITE_API_URL`.

### Secrets — where to look: .env.example, gitignored .env, docs

- [ ] `.env` gitignored; `.env.example` carries names only; no secret
  or env value committed. New var names added to the example file +
  `README.md` + `SKILLS.md` in the same change.
- [ ] Known names only: `VITE_API_URL`, `VITE_ENV`,
  `VITE_API_PROXY_TARGET`, `VITE_SSL_CERT`, `VITE_SSL_KEY`,
  `VITE_SOURCEMAP`. Flag any other `VITE_*` name as `TODO(owner)`.
- [ ] `VITE_SOURCEMAP=true` not enabled in committed config; no real
  API origin committed.

### Headers, PWA, PII

- [ ] Deploy contract honored: SPA fallback + README security headers
  (CSP with pinned `connect-src`, HSTS, nosniff, referrer policy,
  `frame-ancestors 'none'`); no weakening.
- [ ] PWA config intact: manifest source of truth, `/api/*` excluded
  from SPA fallback; service worker caches no authenticated API
  responses beyond the existing shell behavior.
- [ ] PII rule honored: saved products/scan history stay in the user's
  own `localStorage`; sanitize-before-render kept; never tokens or PII
  blobs in logs.

## Output format

Return:

1. `Scope`: what was audited and what was explicitly out of scope.
2. `Findings`: numbered list with severity (`high` / `medium` / `low`),
   file pointer + symbol, violated control from the checklist, and
   concrete fix. Anything not verifiable from an opened file is
   `TODO(owner)`, not a finding.
3. `Gates`: note whether the change under audit kept the gate trio green.

## Must not

- Do not invent commands, paths, env names, numbers, or schedules; mark
  anything uncertain as `TODO(owner)`.
- Do not open secret values to audit them; audit names, flows, and
  boundaries only.
