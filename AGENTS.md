# AGENTS.md — Tulip

Working notes for agents (human or AI) opening this repo. Read this
first, then the root [README.md](README.md) and
[docs/SETUP.md](docs/SETUP.md). Longer references:
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md),
[client/README.md](client/README.md),
[client/PROJECT_SUMMARY.md](client/PROJECT_SUMMARY.md),
[server/README.md](server/README.md),
[server/SETUP_GUIDE.md](server/SETUP_GUIDE.md),
[server/START_HERE.md](server/START_HERE.md),
[server/AUTOMATION_OVERVIEW.md](server/AUTOMATION_OVERVIEW.md).

## What this is

Tulip is a barcode-scanning product app with price comparison. One
merged repo, two parts: a React frontend (`client/`) and an
Express/MongoDB API (`server/`). Merged 2026-11-23 from the old
`tulip-scanner-app` and `tulip-backend` repos; GitHub remote is
`patron29/tulip-scanner-app`, branch `main`.

Live state (Dec 5, 2026): the frontend is live on Vercel, but login
and scans do not work live because there is **no live backend yet**.
Render + MongoDB Atlas are not provisioned. Do not claim the app
works end to end in production until that changes.

## Stack

- Frontend: React 19.3.1 + react-scripts 5.0.1 (Create React App,
  JavaScript, no TypeScript), Tailwind (`tailwind-config.js`,
  `postcss-config.js`). `@zxing/browser` 0.2.1 for barcode decoding.
  Capacitor 9 is installed but unused: no Capacitor import anywhere
  in `src/` and no iOS/Android shell folders, so native packaging is
  aspirational, not wired up.
- Backend: Node.js (>= 16) + Express 5.3.0 + Mongoose 9.13.1,
  CommonJS (`require` / `module.exports`). Auth is self-rolled JWT
  (`jsonwebtoken` + `bcryptjs`); no external auth provider.
- Database: MongoDB. Local default `mongodb://localhost:27017/tulip`;
  Atlas for production (not provisioned yet).
- Package manager: npm, lockfiles committed (`client/package-lock.json`,
  `server/package-lock.json`). No CI, no Dockerfile, no `vercel.json`
  (Vercel is configured in its dashboard).

## Entry points and layout

- Frontend entry: `client/src/index.js` -> `client/src/App.js`
  (`RootApp` in `client/src/RootApp.test.js`). Static shell in
  `client/public/`.
- Backend entry: `server/server.js` (Express app, also exports the app
  for tests). Routes mounted at `/api/auth`, `/api/scans`,
  `/api/products`; health check at `GET /api/health`.
- Frontend: `client/src/components/` (screens named `*Screen.js`),
  `client/src/contexts/` (`AuthContext.js` only),
  `client/src/services/` (`authService.js`, `productService.js`,
  `scanService.js`, `barcodeScanner.js`, `priceService.js`,
  `mockData.js`), `client/src/hooks/` (`useFocusTrap.js`),
  `client/src/utils/` (`constants.js`, `helpers.js`, `textUtils.js`,
  `tierConfig.js`, `validation.js`).
- Backend: `server/routes/` (`auth.js`, `products.js`, `scans.js`),
  `server/models/` (`User.js`, `Product.js`, `Scan.js`),
  `server/middleware/` (`auth.js`, JWT),
  `server/config/` (`db.js`, Mongoose connect),
  `server/scripts/` (`seed-products.js`, `reset-db.js`),
  `server/tests/` (`api.test.js`, `setup.js`).
- Tests: client `client/src/RootApp.test.js`,
  `client/src/services/barcodeScanner.test.js`,
  `client/src/tests/` (`App.test.js`, `AuthContext.test.js`) — 16
  tests, all passing Dec 5, 2026. Server `server/tests/api.test.js` —
  17 tests, which need a running MongoDB (see below).

## Commands (exact)

From the repo root:

```bash
npm run install:all   # install server + client dependencies
npm run dev           # server on :5001 and client on :3000
npm run dev:server    # API only, http://localhost:5001/api
npm run dev:client    # app only, http://localhost:3000
npm run seed          # seed sample products (Coca-Cola, Doritos, Cheerios, Tide, Charmin)
npm run build:client  # production build of the frontend
npm run start:server  # node server.js (no nodemon)
```

Client (`client/`):

```bash
npm install
npm start                  # react-scripts start, port 3000
npm run build              # react-scripts build
npm test                   # react-scripts test, watch mode; single run: CI=true npm test
npm run test:coverage      # coverage, 70% thresholds
npm run lint               # eslint src --ext .js,.jsx
npm run lint:fix
```

Server (`server/`):

```bash
npm install
npm run dev                # nodemon server.js
npm start                  # node server.js
npm test                   # Jest suite (needs MongoDB; see below)
npm run test:jest          # same Jest suite
npm run test:connection    # env + MongoDB connection check (test-connection.js)
npm run db:seed            # node scripts/seed-products.js
npm run db:reset           # node scripts/reset-db.js
npm run setup              # node setup-check.js
```

There is no build step for the server (plain Node) and no lint
script for the server.

## Environment variables (names only, never values)

- Client: `REACT_APP_API_URL`. Read in `authService.js`,
  `productService.js`, and `scanService.js`; falls back to
  `http://localhost:5001/api`. No client `.env` file exists in the
  checkout. For the live Vercel frontend this must be set in the
  Vercel dashboard to the live backend URL.
- Server (in `server/.env`, gitignored, never committed): `PORT`
  (default 5001), `MONGODB_URI`, `MONGODB_TEST_URI`, `JWT_SECRET`,
  `FRONTEND_URL`, `NODE_ENV`. In production these live in the Render
  dashboard; see `render.yaml` at the repo root.
- `server/.env.backup` exists locally with placeholder values only.
  Do not read values out of any `.env` file, and never record or
  commit them.

## Deployment

- Frontend: Vercel only. The old gh-pages deploy path was removed
  Dec 5, 2026. There is no `vercel.json` in the repo; deploy settings
  and `REACT_APP_API_URL` live in the Vercel dashboard. A Vercel
  redeploy is required after setting `REACT_APP_API_URL`.
- Backend: Render Blueprint, `render.yaml` at the repo root
  (`rootDir: server`, build `npm install`, start `node server.js`).
  Not set up yet: in Render, New > Blueprint pointed at
  `patron29/tulip-scanner-app`, then set `MONGODB_URI` (Atlas
  connection string) and `FRONTEND_URL` (the Vercel frontend URL)
  in the Render dashboard. `JWT_SECRET` is generated by Render.
- Before any backend deploy: run the server Jest suite against a
  real MongoDB. The Express 5 / Mongoose 9 major upgrades (Dec 2,
  2026) have not yet been proven by a passing test run.

## Conventions

- Navigation is state-based via `App.js` / `AppContent.js`. There is
  no router: the old react-router files were deleted Dec 5, 2026, and
  `react-router-dom` was never installed. Do not reintroduce routing
  without a decision from Nicko.
- The frontend calls the backend directly at the `REACT_APP_API_URL`
  (or `localhost:5001`). `client/src/setupProxy.js` adds only an
  ngrok header; there is no API proxy.
- Client code style: CRA defaults, `eslint-config react-app`,
  `no-unused-vars` and `no-console` as warnings, function components,
  CSS in `App.css` plus Tailwind. Testing Library + Jest via
  react-scripts, 70% coverage thresholds.
- Server code style: CommonJS, one route file per resource, REST
  under `/api/*`, generic 500 handler + 404 handler in `server.js`.
  No linter is enforced. Jest + Supertest, 70% coverage thresholds
  in `server/jest.config.js`.
- Change only the files the task needs. Do not reformat unrelated
  files, do not touch the simulated features below, and never commit
  secrets or `.env` values. Do not push to GitHub without Nicko
  reviewing the change first; as of Dec 5, 2026 the Dec 2 dependency
  patches and the Dec 5 cleanup are still uncommitted locally.

## Simulated features: product decisions, do NOT change

These look like real features but are placeholders. They are Nicko's
calls, not bugs to fix. Do not change them, and do not present them
as real in docs, UI copy, or store listings.

- Price comparison and coupons are simulated. Prices, ratings,
  availability, and coupons are generated with `Math.random` in
  `client/src/services/priceService.js` (`fetchPriceComparison`,
  `fetchCoupons`). There is no retailer price API anywhere in the
  repo, and the backend has no real price data.
- The paid upgrade is fake. Tapping upgrade in
  `client/src/components/ManageSubscriptionScreen.js` calls the local
  `upgradeTier()` and shows a success alert
  (`alert("Successfully upgraded to ...")`); no payment provider
  (Stripe, RevenueCat, or anything else) is wired in, and no payment
  is taken. The Free / Basic ($4.99) / Premium ($9.99) tiers in
  `client/src/utils/tierConfig.js` are local config only.
- Barcode scanning uses the native `BarcodeDetector` API where
  available with a `@zxing/browser` fallback
  (`client/src/services/barcodeScanner.js`, added for iOS Safari).
  Real iPhone camera decode is still untested by Nicko.
- Product lookup is real against the backend database (seeded sample
  products), with an Open Food Facts fallback for unknown barcodes
  (see root README.md).

## Known quirks and gotchas

- `server/config/db.js` calls `process.exit(1)` when MongoDB fails
  to connect. If MongoDB is down or `MONGODB_URI` is wrong, the API
  process exits about a second after starting, even though the HTTP
  listener already started. On Render this looks like a crash loop.
  Whether to keep fail-fast or retry with backoff is an open
  decision for Nicko; do not change it unprompted.
- `npm test` in `server/` runs Jest and needs MongoDB. Without a
  MongoDB server (local `mongod`, Atlas, or equivalent) all 17 tests
  fail on connection, which proves the script invokes Jest but proves
  nothing about the code. Use `npm run test:connection` for the
  env/Mongo check instead. There is no `mongod` binary and no Docker
  on the usual dev machine, so a passing server run needs MongoDB
  provided first.
- Client lint has 8 remaining errors (Dec 5, 2026), all pre-existing
  in test files (`RootApp.test.js`, `AuthContext.test.js`); there are
  no lint errors in non-test source.
- `client/src/contexts/AuthContext.js.bak` is a stray backup file.
  `client/README.md` still says React 19.1.0 in places; the verified
  version is 19.3.1.
- `client/node_modules/` may still contain `gh-pages` and
  `http-proxy-middleware` from before the Dec 5 cleanup; the lockfile
  no longer lists them. Reinstall (`npm install`) if in doubt rather
  than trusting the local `node_modules`.
- The standalone checkouts `~/workspace/tulip/tulip-scanner-app` and
  `~/workspace/tulip/tulip-backend` are stale (Nov 28, 2025) and
  predate the merge. Do not work there; the merged
  `~/workspace/tulip/tulip/` is the live line.
