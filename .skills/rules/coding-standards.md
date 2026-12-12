# Coding standards — tulip-scanner-app

Always-on rules for every change. Each rule traces to a real repo file.

## Language and strictness

- Plain JavaScript, `type: module` (file: `package.json`). Components and
  other JSX files use `.jsx`; services and utils stay `.js`. There is no
  TypeScript — do not add it unasked.
- Node 20+ required; `.nvmrc` pins 24.
- Lint gate: `npm run lint` (`eslint .`; config: `eslint.config.js`,
  ESLint 9 flat config + react + react-hooks). 0 errors expected;
  warnings are advisory and must not grow. `npm run lint:fix` applies
  autofixes.
- Change only the files the task needs. No re-architecting, renames, or
  migrations as a side effect. Work stays on `revamp/modernize` unless
  the task says otherwise.

## Imports and module layout

- No import alias; relative imports throughout. `index.html` lives at
  the project root (Vite convention).
- Where new modules go:
  - `src/components/` — screens and UI components (`.jsx`), plus
    `icons/` (RetailerIcon, RetailerLogo, ProductIcon).
  - `src/contexts/` — `AuthContext.jsx` (session, tier, scan counters).
  - `src/hooks/` — `useFocusTrap.js` (modal focus trap for a11y).
  - `src/services/` — API clients + `barcodeScanner.js`
    (html5-qrcode wrapper) + `mockData.js` (`.js` only).
  - `src/utils/` — validation, sanitize, settings, config, tierConfig,
    constants, helpers, textUtils, logger (`.js` only).
- Navigation is a deliberate lightweight custom system
  (`window.tulipNavigate` / `window.tulipShowUpgrade` globals owned by
  `AppContent`) — do NOT add React Router (see README + `AppContent.jsx`).
- Client/backend boundary: no backend in this repo. All `/api` calls go
  through the dev proxy to `VITE_API_PROXY_TARGET` (default
  `https://localhost:5001`, self-signed cert accepted in dev only).
  Production sets `VITE_API_URL` to the real API origin at build time.

## Domain conventions

- **Scan pipeline:** `processBarcode` in
  `src/components/AppContent.jsx` is the single funnel — camera,
  manual, and demo scans all go through it. Keep it that way.
- **Scan counts:** sync from backend `_scanInfo` with a local-decrement
  fallback; treat backend data/403s as authoritative, local counters as
  UX hints. Rate limiting in `ValidationRules.checkRateLimit` is
  `localStorage`-based and bypassable — keep as UX hint only.
- **Session:** token + user in `localStorage` (known limitation, see
  security-rules). Per-user state (saved products, scan results) is
  cleared on logout/account switch — preserve that.
- **A11y:** `document.title` + focus move on every navigation; modals
  use the `useFocusTrap` hook. Bare `alert()` calls in `AppContent.jsx`
  are tech debt slated for an in-app toast component — do not add new
  `alert()` calls.
- **Error shape:** API errors surface via the service layer to UI copy;
  never leak raw store/backend errors to users. Never log secrets,
  tokens, or full PII (`src/utils/logger.js` is the logging helper;
  `no-console` warns except `warn`/`error`).
- **Styling:** Tailwind CSS 3 via PostCSS, compiled at build time
  (`tailwind.config.js`, `postcss.config.js`); global styles in
  `src/index.css` (+ `src/tailwind-custom.css`), legacy `src/App.css`.
  Icons are Lucide React. Injected component styles currently require
  `style-src 'unsafe-inline'` in the host CSP — verify before tightening.

## Third-party usage limits

- Scanning: `html5-qrcode` (UPC/EAN/QR) behind the
  `src/services/barcodeScanner.js` wrapper — keep the wrapper API so
  `ScannerScreen` doesn't change. The library is unmaintained (last
  release 2023); the planned path is native `BarcodeDetector` with a
  maintained ponyfill.
- PWA: `vite-plugin-pwa` (auto-update service worker, precached app
  shell; `public/manifest.json` is the source of truth with `manifest:
  false` in config; `/api/*` excluded from SPA fallback via
  `navigateFallbackDenylist`). Do not weaken the offline shell or the
  `/api/*` exclusion.
- Auth: JWT against the Tulip backend; social login is a deliberate
  disabled stub — do not re-enable without a real OAuth flow.
- Production builds must not ship source maps (`VITE_SOURCEMAP` unset
  by default; `true` only for local prod-build debugging).
