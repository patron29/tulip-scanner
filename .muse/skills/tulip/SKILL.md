# Tulip skill

A working playbook for an agent opening the Tulip repo. Tulip is a
barcode-scanning product app with price comparison: a React frontend
(`client/`) and an Express/MongoDB API (`server/`), in one merged
repo. GitHub: `patron29/tulip-scanner-app`, branch `main`. Local
checkout: `~/workspace/tulip/tulip/`.

## First: read these

1. `AGENTS.md` at the repo root — the working guide (stack, exact
   commands, env vars, deployment, simulated features, quirks).
2. `README.md` at the repo root — honest state of what works.
3. `docs/SETUP.md` — prerequisites, install, env, first run.
4. `docs/ARCHITECTURE.md` — stack, layout, data flow, API surface.
5. `CONTRIBUTING.md` — branches, checks, what not to change.

Existing docs to link to, not duplicate: `client/README.md`,
`client/PROJECT_SUMMARY.md`, `server/README.md`,
`server/SETUP_GUIDE.md`, `server/START_HERE.md`,
`server/AUTOMATION_OVERVIEW.md`.

## What it is, in one paragraph

A browser SPA (React 19.3.1 + Create React App, Tailwind) talks
directly to an Express 5 + Mongoose 9 API backed by MongoDB. Auth is
self-rolled JWT (Bearer token in `localStorage`). Barcode decoding
uses the native `BarcodeDetector` API with a `@zxing/browser`
fallback for iOS Safari. Product lookup is real against the seeded
database (with an Open Food Facts fallback); price comparison,
coupons, and the paid upgrade are simulated placeholders and must
not be changed or presented as real. The frontend is live on Vercel;
there is no live backend yet (Render + Atlas not provisioned), so
live login/scans do not work.

## Exact commands

From the repo root:

```bash
npm run install:all   # install server + client deps
npm run dev           # server :5001 + client :3000
npm run dev:server
npm run dev:client
npm run seed          # seed sample products
npm run build:client
npm run start:server
```

Client (`client/`): `npm start` (:3000), `npm run build`,
`CI=true npm test` (16 tests, single run), `npm run test:coverage`,
`npm run lint` / `npm run lint:fix`.

Server (`server/`): `npm run dev` (nodemon), `npm start`,
`npm test` (Jest, 17 tests, **needs MongoDB**),
`npm run test:connection` (env + Mongo check),
`npm run db:seed`, `npm run db:reset`, `npm run setup`. No build
step, no lint script.

## Where things live

- Frontend entry: `client/src/index.js` -> `client/src/App.js`.
  Navigation is state-based in `App.js` / `AppContent.js`; there is
  no router and `react-router-dom` was never installed.
- Components: `client/src/components/` (screens are `*Screen.js`).
  Services: `client/src/services/` (`authService.js`,
  `productService.js`, `scanService.js`, `barcodeScanner.js`,
  `priceService.js`, `mockData.js`). Context: only
  `client/src/contexts/AuthContext.js`. Utils:
  `client/src/utils/` (`constants`, `helpers`, `textUtils`,
  `tierConfig`, `validation`).
- Backend entry: `server/server.js` (mounts `/api/auth`,
  `/api/scans`, `/api/products`; `GET /api/health`).
  Routes: `server/routes/`; models: `server/models/` (`User`,
  `Product`, `Scan`); JWT middleware: `server/middleware/auth.js`;
  DB connect: `server/config/db.js`; scripts:
  `server/scripts/` (`seed-products.js`, `reset-db.js`); tests:
  `server/tests/` (`api.test.js`, `setup.js`).
- Deploy: `render.yaml` at the repo root (Render Blueprint,
  `rootDir: server`). No `vercel.json`; Vercel is configured in its
  dashboard.

## Environment variables (names only, never values)

- Client: `REACT_APP_API_URL` (falls back to
  `http://localhost:5001/api`). Set it in the Vercel dashboard for
  the live frontend; no client `.env` file exists.
- Server (`server/.env`, gitignored): `PORT` (default 5001),
  `MONGODB_URI`, `MONGODB_TEST_URI`, `JWT_SECRET`, `FRONTEND_URL`,
  `NODE_ENV`.
- Never read values out of a `.env` file, never record or commit
  them, never push without Nicko reviewing first.

## Conventions

- Client: CRA defaults, eslint react-app, `no-unused-vars` /
  `no-console` as warnings, function components, Testing Library +
  Jest, 70% coverage thresholds.
- Server: CommonJS, one route file per resource, REST under `/api/*`,
  generic 500 + 404 handlers in `server.js`, Jest + Supertest, 70%
  coverage thresholds in `server/jest.config.js`.
- Change only the files the task needs. Do not reformat unrelated
  files.

## Common tasks

- **Run it locally:** `npm run install:all`, create `server/.env`
  (keys above), `npm run seed`, `npm run dev`, open
  `http://localhost:3000`. Check
  `curl http://localhost:5001/api/health` if the app cannot reach
  the API.
- **Run client tests / build:** `cd client && CI=true npm test`
  then `npm run build`. Expect 16/16 passing. Lint has 8 known
  pre-existing errors in test files only.
- **Run server tests:** needs a running MongoDB first; without one
  all 17 tests fail on connection. Then `cd server && npm test`.
  Use `npm run test:connection` for the env/Mongo check.
- **Add an API route:** new file in `server/routes/`, mount it in
  `server/server.js` under `/api/*`, add the Mongoose model in
  `server/models/` if needed, cover it in `server/tests/api.test.js`.
- **Add a screen:** new `*Screen.js` in `client/src/components/`,
  lazy-load it in `AppContent.js`, wire its navigation state in
  `App.js`. Do not add a router.
- **Deploy the frontend:** set `REACT_APP_API_URL` in the Vercel
  dashboard, then redeploy. There is no live backend yet, so do not
  expect live login/scans to work until Render + Atlas are
  provisioned (see `render.yaml`: set `MONGODB_URI` and
  `FRONTEND_URL` in Render; `JWT_SECRET` is generated by Render).
- **Verify a change end to end:** `npm run dev` from the root, sign
  up, log in, look up a seeded barcode.

## What NOT to do

- Do not change the simulated features: price comparison and
  coupons (`client/src/services/priceService.js`, `Math.random`
  prices) and the paid upgrade (local `upgradeTier()` + success
  alert in `ManageSubscriptionScreen.js`, no payment provider).
  They are Nicko's product decisions. Do not wire in Stripe,
  RevenueCat, or a real price API, and do not present them as real
  features.
- Do not reintroduce `react-router-dom`, a proxy in `setupProxy.js`,
  or the removed gh-pages deploy path.
- Do not change `server/config/db.js` fail-fast behaviour
  (`process.exit(1)` on MongoDB failure) unprompted; it is an open
  decision for Nicko.
- Do not work in the stale standalone checkouts
  (`~/workspace/tulip/tulip-scanner-app`,
  `~/workspace/tulip/tulip-backend`); the merged repo is the only
  live line.
- Do not commit secrets, `.env` values, or generated output, and do
  not push to GitHub without Nicko's review. As of Dec 5, 2026 the
  Dec 2 dependency patches and Dec 5 cleanup are still uncommitted
  locally; review them before adding more on top.
- Do not claim the server suite passes, or that the app works end to
  end live, until a MongoDB-backed test run and a live backend
  exist. Both are still missing.
