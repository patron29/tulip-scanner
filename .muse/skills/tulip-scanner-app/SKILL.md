# tulip-scanner-app — agent skill

Working playbook for an agent opening the tulip-scanner-app repo.
There is no `AGENTS.md` or `CONTRIBUTING.md`; `README.md` is accurate and
is the doc to read first, with `SETUP.md` and `CHANGELOG.md` as backup.

## What it is

**Tulip** — a React PWA product-scanner app: scan barcodes with the phone
camera (or type them manually), look up products, compare prices across
retailers, and find/apply coupons. Tiered accounts (free / basic /
premium) backed by a JWT backend; saved products persist in
`localStorage`. Installable PWA with an offline app shell (Workbox),
dark mode, and pull-to-refresh.

Repo: `https://github.com/patron29/tulip-scanner-app.git`, checked out on
branch `revamp/modernize` (the modernization branch — not `main`), HEAD
`bfeec4e` as of the Dec 12, 2026 inspection. Local checkout:
`/Users/npatron/projects/tulip-scanner-app`. CI
(`.github/workflows/ci.yml`) runs lint + test + build on pushes to
`main` and `revamp/**`.

## Stack

- Vite 6 + React 19 + React DOM (`type: module`, `.jsx` for components,
  `.js` for services/utils).
- Styling: Tailwind CSS 3 via PostCSS, compiled at build time; icons are
  Lucide React. Global styles in `src/index.css`, legacy `src/App.css`.
- PWA: `vite-plugin-pwa` (auto-update service worker, precached app
  shell; `public/manifest.json` is the source of truth, `manifest: false`
  in config; `/api/*` excluded from SPA fallback).
- Auth: JWT against the Tulip backend; dev proxy forwards `/api` to
  `VITE_API_PROXY_TARGET` (default `https://localhost:5001`, self-signed
  cert accepted in dev only). Token + user in `localStorage`.
- Scanning: `html5-qrcode` (UPC/EAN/QR; unmaintained since 2023 — README
  plans a future move to native `BarcodeDetector`).
- Tests: Vitest 4 + React Testing Library + jsdom (11 suites under
  `src/tests/` plus `src/RootApp.test.jsx`; README says 84 tests).
- Lint: ESLint 9 flat config (`eslint.config.js`) + react + react-hooks.
- Node 20+ required; `.nvmrc` pins 24. No TypeScript, no router
  dependency — navigation is a deliberate lightweight custom system
  (`window.tulipNavigate` / `window.tulipShowUpgrade` globals owned by
  `AppContent`).

## Exact commands

From `package.json` scripts + `README.md` (verified in the manifest, not
run here):

```bash
npm ci                 # install (CI uses this)
cp .env.example .env   # optional; defaults work out of the box
npm run dev            # dev server at http://localhost:3000 (also npm start)
npm test               # Vitest watch mode
npm run test:run       # Vitest run once (CI uses this)
npm run test:coverage  # Vitest with coverage
npm run lint           # ESLint (0 errors expected; warnings advisory)
npm run lint:fix       # ESLint with --fix
npm run build          # production build into build/
npm run preview        # serve the production build locally
```

Phone testing (same Wi-Fi): the dev server binds all interfaces, so open
the printed `Network:` URL on the phone; for camera use, set
`VITE_SSL_CERT` / `VITE_SSL_KEY` in `.env` (see `.cert/`) and open
`https://<lan-ip>:3000` — getUserMedia needs a secure context.

## Where things live

```text
index.html                # Vite entry (root): meta/OG tags, manifest + icon links
vite.config.js            # dev server/proxy/HTTPS, build (build/, no sourcemaps by default), Vitest config
eslint.config.js          # ESLint 9 flat config
src/index.jsx / src/App.jsx       # entry; App wires AuthProvider + AppContent + login/upgrade state
src/components/AppContent.jsx     # THE hub: custom navigation, scan pipeline (processBarcode), prices, coupons, settings
src/components/           # Home, Scanner, ProductDetail, Profile, Settings, Subscription, ManageSubscription,
                          # Login, UpgradeModal, PriceComparison, PriceHistoryChart, CouponList, RetailerLinks,
                          # AppHeader, Footer, SplashScreen, PullToRefresh, TermsOfService, PrivacyPolicy,
                          # ErrorBoundary, TulipLogo, icons/ (RetailerIcon, RetailerLogo, ProductIcon)
src/contexts/AuthContext.jsx      # session, login/register/logout, socialLogin (disabled stub), tier upgrade, scan counters
src/services/             # authService, productService, priceService, scanService, barcodeScanner (html5-qrcode wrapper), mockData
src/utils/                # validation, sanitize, settings, config, tierConfig, constants, helpers, textUtils, logger
src/hooks/useFocusTrap.js # modal focus trap (a11y)
src/tests/ + src/RootApp.test.jsx # Vitest suites; src/setupTests.js is the setup file
public/                   # manifest.json, icons, robots.txt, favicon.ico
.cert/                    # local HTTPS certs for phone camera testing (see vite.config.js)
build/                    # production output (generated; currently present in the tree)
.github/workflows/ci.yml  # CI: npm ci → lint → test:run → build, uploads build/ artifact
.env.example              # VITE_API_URL, VITE_ENV, VITE_API_PROXY_TARGET, VITE_SSL_CERT/KEY, VITE_SOURCEMAP
SETUP.md / CHANGELOG.md / LICENSE (MIT)
```

Key behaviors to know: `processBarcode` in `AppContent` is the single
scan pipeline (camera, manual, demo all funnel through it); scan counts
sync from backend `_scanInfo` with a local-decrement fallback; per-user
state (saved products, scan results) is cleared on logout/account switch;
`document.title` + focus move on every navigation for a11y. Social login
is a deliberate disabled stub — the old version forged unverified
identities (see the SECURITY comment in `AuthContext.jsx`); do not
re-enable without a real OAuth flow. Known backend-owned gaps (README):
JWT in `localStorage`, client-side-only scan rate limiting, no password
reset on the backend.

## Bootstrap (agent run steps)

1. Read `README.md` (accurate, includes env table + deploy contract), then
   `src/components/AppContent.jsx` and `src/contexts/AuthContext.jsx`.
2. `npm ci`, optionally `cp .env.example .env`; `npm run dev` serves
   `http://localhost:3000`. No backend is in this repo — `/api` calls go
   through the dev proxy to `VITE_API_PROXY_TARGET`.
3. Before calling a change done, mirror CI: `npm run lint`,
   `npm run test:run`, `npm run build` — all three must pass.
4. Deploy contract (static host): SPA fallback to `/index.html` plus the
   security headers in the README (CSP with `connect-src` pinned to the
   API origin, HSTS, nosniff, referrer policy). Never commit real API
   origins or secrets; production sets `VITE_API_URL` at build time.

## Buff up (concrete agentic improvements from inspection)

- **Replace `alert()` with in-app toasts:** `AppContent.jsx` still calls
  bare `alert()` for save-limit, coupon-gating, and upgrade outcomes.
  Add one small toast component and route all four call sites through it.
- **Untrack `build/`:** the generated production output is checked into
  the tree. Add `build/` to `.gitignore`, remove it from git, and rely on
  the CI-uploaded artifact instead.
- **Migrate off `html5-qrcode`:** last release 2023, unmaintained. Follow
  the README's planned path: native `BarcodeDetector` with a maintained
  ponyfill, keeping the `src/services/barcodeScanner.js` wrapper API so
  `ScannerScreen` doesn't change.
- **Move JWT out of `localStorage`:** requires the backend to set an
  httpOnly/Secure/SameSite cookie (README flags this); client side, drop
  token reads from `authService` to cookie-authenticated fetch once the
  backend supports it.
- **Enforce scan limits server-side:** `ValidationRules.checkRateLimit`
  and the remaining-scans gate are `localStorage`-based and bypassable;
  keep them as UX hints but treat backend `_scanInfo`/403s as authoritative.
- **Split `AppContent.jsx`:** it owns navigation, scanning, prices,
  coupons, settings, and refresh in one ~500-line component. Extract the
  scan pipeline (`processBarcode` + `canScan` + `simulateScan`) into a
  `useScanPipeline` hook with Vitest coverage first.
- **Pin the CSP host-side and test it:** the README's recommended headers
  are host config, not repo config — add them to the actual host and
  verify `style-src 'unsafe-inline'` is still required before tightening.

## What NOT to do

- Do not add React Router — the custom `window.tulipNavigate` system is
  deliberate (see README + `AppContent.jsx`).
- Do not re-enable social login without a real, server-verified OAuth
  flow (see the SECURITY comment in `AuthContext.jsx`).
- Do not enable `VITE_SOURCEMAP=true` in committed config — production
  builds must not ship source.
- Do not push to GitHub unless explicitly asked; work stays on
  `revamp/modernize` unless the task says otherwise.
