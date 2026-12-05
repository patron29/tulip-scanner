# Tulip Architecture

How the pieces fit together. For day-to-day commands and setup, see
[AGENTS.md](../AGENTS.md) and [SETUP.md](SETUP.md). For the honest
state of what works, see the root [README.md](../README.md).

## Overview

Tulip is a barcode-scanning product app with price comparison. It is
one merged repo with two parts that run as separate processes in
development and deploy to separate hosts in production:

```
tulip/
  client/   React 19 SPA (Create React App)  -> Vercel (live)
  server/   Express 5 + Mongoose API         -> Render (planned, not live)
  render.yaml                               -> Render Blueprint for server/
```

The frontend is a browser SPA. It has no backend of its own: it calls
the API directly over HTTP. There is no server-side rendering and no
API proxy (`client/src/setupProxy.js` only adds an ngrok header).

## Stack

| Part | Stack |
| --- | --- |
| Frontend | React 19.3.1, react-scripts 5.0.1 (CRA), Tailwind, lucide-react, `@zxing/browser` 0.2.1 |
| Backend | Node.js >= 16, Express 5.3.0, Mongoose 9.13.1, `jsonwebtoken` + `bcryptjs` |
| Database | MongoDB (local `mongodb://localhost:27017/tulip`; Atlas in production) |
| Auth | Self-rolled JWT, Bearer token in `Authorization` header, stored in `localStorage` |
| Package manager | npm, lockfiles committed |

No CI, no Dockerfile, no `vercel.json`. Capacitor 9 is installed in
the client but unused: nothing in `src/` imports it and there is no
iOS/Android shell, so native packaging is not wired up.

## Folder layout

```
client/
  public/              static shell (index.html, manifest, icons)
  src/
    App.js             root component; owns screen state and navigation
    index.js           CRA entry point
    components/        screens (*Screen.js) + shared UI (AppContent, AppHeader,
                       ErrorBoundary, UpgradeModal, PricingPlans, ...)
    contexts/          AuthContext.js (the only context)
    services/          API clients + device/utility services
    hooks/             useFocusTrap.js
    utils/             constants, helpers, textUtils, tierConfig, validation
    tests/             App.test.js, AuthContext.test.js
    RootApp.test.js
    setupProxy.js      ngrok header only, no API proxy
    reportWebVitals.js web-vitals v6 API (onCLS/onINP/onFCP/onLCP/onTTFB)

server/
  server.js            Express app; mounts routes, health check, error/404 handlers
  routes/              auth.js, products.js, scans.js
  models/              User.js, Product.js, Scan.js (Mongoose)
  middleware/          auth.js (JWT verification)
  config/              db.js (Mongoose connect)
  scripts/             seed-products.js, reset-db.js
  tests/               api.test.js, setup.js (Jest + Supertest)
  jest.config.js       testMatch tests/**/*.test.js, 70% coverage thresholds
```

## Data flow

### Auth

1. The user signs up or logs in from `LoginScreen`. `authService.js`
   posts to `/api/auth/*` and stores the returned JWT in
   `localStorage`.
2. `AuthContext` holds the current user (including `tier` and
   `scansRemaining`) and exposes `upgradeTier` / `decrementScans`.
3. Every authenticated request sends
   `Authorization: Bearer <token>`. `server/middleware/auth.js`
   verifies the JWT and rejects unauthenticated requests.

### Scanning and product lookup

1. `ScannerScreen` captures a barcode. Decoding uses the native
   `BarcodeDetector` API where available, with a `@zxing/browser`
   fallback (`client/src/services/barcodeScanner.js`, added for iOS
   Safari). A manual barcode entry path also exists.
2. `productService.js` calls `GET /api/products/:barcode` with the
   token. The backend looks the barcode up in MongoDB and falls back
   to Open Food Facts for unknown barcodes.
3. On a successful lookup, `scanService.js` records the scan with
   `POST /api/scans`, and the app shows `ProductDetailScreen` with
   the price comparison and coupons.
4. Scan history and saved products are read back from
   `/api/scans` and `/api/products` (`/search`, `/saved`).

### Price comparison and coupons (simulated)

`fetchPriceComparison` and `fetchCoupons` in
`client/src/services/priceService.js` do not call any API. They wait
~1-1.5s, then generate prices, ratings, availability, and coupons
with `Math.random` from a base price per product category. This is a
deliberate placeholder (see AGENTS.md), not a bug: there is no
retailer price API in the repo and the backend holds no real price
data.

### Tiers and upgrades (simulated)

Tiers are local config in `client/src/utils/tierConfig.js`: Free
(5 scans/month), Basic ($4.99/month, 100 scans), Premium ($9.99/month,
unlimited). `checkFeatureAccess` / `getRemainingScans` gate features
in the client. Upgrading calls the local `upgradeTier()` and shows a
success alert (`ManageSubscriptionScreen.js`); no payment provider is
wired in and no money moves.

## API surface

Base URL: `process.env.REACT_APP_API_URL` in the client, defaulting
to `http://localhost:5001/api`. The server listens on `PORT`
(default 5001) and mounts:

| Route | Purpose |
| --- | --- |
| `GET /api/health` | Health check, returns `{ success: true, message: "Tulip API is running", ... }` |
| `/api/auth` | Signup, login, current user (JWT) |
| `/api/scans` | Record scans, scan history |
| `/api/products` | Product lookup by barcode (`GET /:barcode`, declared last so it does not swallow `/search` or `/saved`), search, saved products |

CORS allows `FRONTEND_URL` (default `http://localhost:3000`) with
credentials. The server exports the Express app for tests and only
starts listening when `NODE_ENV !== 'test'`. In test mode it skips
the database connection; `tests/setup.js` handles test setup instead.

## External services

| Service | Status |
| --- | --- |
| MongoDB Atlas | Planned for production, not provisioned. Local MongoDB is the dev database. |
| Render | Planned backend host (Blueprint in `render.yaml`). Not set up. |
| Vercel | Live frontend host. Deploy config and env vars live in the Vercel dashboard. |
| Open Food Facts | Fallback for unknown barcodes, called from the backend product lookup. |

No payment provider, no external price-data provider, no external
auth provider, no analytics or error-tracking service.

## Deployment target

- Frontend: Vercel, from `client/`. The only deploy path; the old
  gh-pages path was removed Dec 5, 2026. `REACT_APP_API_URL` must be
  set in the Vercel dashboard to the live backend URL, then redeploy.
- Backend: Render web service `tulip-backend` via the Blueprint in
  `render.yaml` (`rootDir: server`, build `npm install`, start
  `node server.js`). `NODE_ENV=production`; `MONGODB_URI` and
  `FRONTEND_URL` are set manually in the Render dashboard;
  `JWT_SECRET` is generated by Render.
- Current blocker: the backend is not live, so the Vercel frontend
  cannot log in or fetch real products. Provisioning Atlas + Render,
  then setting `REACT_APP_API_URL` on Vercel, is the missing step.

## Known limitations and open decisions

- `server/config/db.js` calls `process.exit(1)` on MongoDB failure,
  so a DB outage kills the API process instead of degrading
  gracefully. Keep fail-fast or switch to retry-with-backoff is
  undecided (Nicko's call).
- The Express 5 / Mongoose 9 major upgrades (Dec 2, 2026) have not
  been proven by a passing test run: the server suite needs MongoDB,
  and there is no MongoDB on the usual dev machine. Run the suite
  against a real MongoDB before deploying the backend.
- Real iPhone camera barcode decode is untested.
- `tests/setup.js` sets a hardcoded test-only JWT secret in the file.
  It is a test secret, but it is a real secret-shaped value in git
  history; moving it to an env var or documenting it as a dummy is
  an open tidy-up.
- The standalone repos (`patron29/tulip-backend`) and local checkouts
  predate the merge; the merged repo is the only live line, and
  whether to archive the standalone backend repo is undecided.
