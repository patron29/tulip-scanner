# tulip-backend — agent skill

Working playbook for an agent opening the tulip-backend repo
(`patron29/tulip-backend`). There is no `AGENTS.md`; start with
`README.md` + `START_HERE.md`, then this skill.

## What it is

Express + MongoDB (Mongoose) REST API for Tulip, a barcode-scanning
price-comparison app: email/social auth with JWT, tiered monthly scan
limits (free 5 / basic 100 / premium unlimited), scan history, and a
product catalogue with Open Food Facts fallback lookup. Repo remote
`https://github.com/patron29/tulip-backend.git`, branch `main`, HEAD
`942369b` ("tests"). Local checkout: `tulip-backend/`.

## Stack

Node >= 16 (engines) + Express 4 + Mongoose 8 + JWT (`jsonwebtoken`)
+ `bcryptjs` + `cors` + `dotenv`; dev: `nodemon`, Jest 30 +
`supertest` + `@types/jest`. No TypeScript, no lint config, no CI.

## Exact commands

From `package.json` scripts and repo scripts (all verified in-repo;
never invent others):

```bash
npm install            # install dependencies
npm run dev            # nodemon server.js — dev server, port 5000
npm start              # node server.js — production server
npm test               # node test-connection.js — MongoDB/connection tester, NOT jest
npm run setup          # node setup-check.js — verify setup is complete
npm run db:seed        # node scripts/seed-products.js — sample products
npm run db:reset       # node scripts/reset-db.js — wipes ALL data
npx jest               # real test suite: tests/api.test.js (needs local MongoDB)
./setup.sh             # Mac/Linux one-click setup (generates .env + JWT secret)
setup.bat              # Windows one-click setup
./start-dev.sh         # quick start wrapper (Mac/Linux)
./test-api.sh          # curl-based endpoint smoke test (Mac/Linux)
```

Key quirk: `npm test` does NOT run Jest — Jest is only reachable via
`npx jest`. Env names (never values): `PORT`, `NODE_ENV`, `MONGODB_URI`,
`JWT_SECRET`, `FRONTEND_URL`, `MONGODB_TEST_URI` (tests only). `.env`
is gitignored and absent from the repo; `.env.backup` holds
`JWT_SECRET` + `MONGODB_URI` template keys.

## Where things live

```text
server.js             # app entry: CORS, JSON, route mounts, /api/health,
                      # error + 404 handlers; exports app; skips listen/DB in test
config/db.js          # connectDB() via MONGODB_URI (exit 1 on failure)
middleware/auth.js    # JWT Bearer -> req.userId + req.user (the GOOD guard)
models/User.js        # email/pass/name, tier, scansThisMonth, googleId/appleId,
                      # savedProducts; matchPassword/comparePassword, canScan,
                      # getScansRemaining, incrementScans, resetMonthlyScans
models/Scan.js        # userId, barcode, productName, scannedAt, prices[]
models/Product.js     # barcode (unique), name/brand/category, nutritionFacts,
                      # prices[], scanCount; text index on name+brand
routes/auth.js        # POST signup/login/google/apple; GET me; PUT upgrade/downgrade
routes/scans.js       # POST /; GET /history (limit 50); GET/DELETE /:id
routes/products.js    # GET /scan/:barcode, /search, /saved; POST|DELETE /save/:id
routes/users.js       # EMPTY (0 bytes) and not mounted — dead file
tests/api.test.js     # supertest suite: health/auth/products/scans/tiers/social
tests/setup.js        # NODE_ENV=test, test JWT secret, MONGODB_TEST_URI, helpers
scripts/seed-products.js  # sample products (Coca-Cola, Doritos, Cheerios, Tide, Charmin)
scripts/reset-db.js       # database reset (destructive)
test-connection.js / setup-check.js  # npm test / npm run setup targets
setup.sh / setup.bat / start-dev.sh / test-api.sh  # automation + helpers
README.md / START_HERE.md / SETUP_GUIDE.md / AUTOMATION_OVERVIEW.md  # docs
```

Mounted routes: `/api/auth`, `/api/scans`, `/api/products`,
`GET /api/health` only. `routes/users.js` is mounted nowhere.

## Bootstrap (agent run steps)

1. Read `README.md`, `START_HERE.md`, this skill; `git status` clean.
2. `npm install`. Do NOT run `npm run db:reset` unasked (destructive).
3. Ensure MongoDB reachable (local `mongodb://localhost:27017/tulip`
   or Atlas) and `.env` present with the six names above.
4. `npm run setup`, then `npm test` (connection check).
5. `npm run dev`, then `./test-api.sh` smoke test in a second shell.
6. `npx jest` for the Jest suite — expect failures (see below); do
   not "fix" tests by weakening assertions, fix code or tests per
   the owner's call.
7. Before submitting: re-run `npm test`, `./test-api.sh`, `npx jest`.

## Buff up (concrete agentic improvements from inspection)

- FIX (breaking): `routes/products.js` defines its own `verifyToken`
  that references `jwt` without requiring `jsonwebtoken` and reads
  `decoded.id` while tokens carry `userId` — every
  `/api/products/*` route 500s/401s. Delete the local copy and use
  `middleware/auth.js` like the other routers.
- Reconcile the products API contract: `README.md` + `tests/api.test.js`
  expect `GET /api/products/:barcode` returning `{success, data}`,
  but the router only serves `/scan/:barcode` with a different shape.
  Implement `GET /:barcode` (or update README + tests — owner call).
- Reconcile scans tests: suite expects `POST /api/scans` → 200 (code
  returns 201) and history `data` as a bare array (code returns
  `{scans, count}`). Align one side; prefer fixing tests to the
  documented `{success, data}` envelope.
- Delete or implement `routes/users.js`: 0 bytes, unmounted. If user
  CRUD is unneeded, remove the file; else implement + mount it.
- Rename the `test` npm script collision: `npm test` runs the
  connection probe, hiding Jest. Move the probe to `test:conn`
  (keep `test-api.sh` working) and let `npm test` run `jest`.
- Drop deprecated Mongoose options in `config/db.js` and
  `tests/api.test.js` (`useNewUrlParser`, `useUnifiedTopology` —
  no-ops with warnings under Mongoose 8).
- Add `.env.example` with the six variable names (values blank) and
  delete or gitignore `.env.backup` (a second secret-adjacent file
  invites drift); add `AGENTS.md` (commands, envelope convention,
  no-reset rule) and `CONTRIBUTING.md` (branch/commit rules).
- Missing hardening per README's own prod list: no rate limiting,
  no `helmet`, no request validation library (hand-rolled checks in
  `routes/auth.js` only), `PUT /upgrade` grants paid tiers with no
  payment hook. Add `express-rate-limit` + `helmet` first; payment
  is an owner decision.
- Social login trusts client-supplied `googleId`/`appleId` with no
  token verification against Google/Apple — verify ID tokens
  server-side before trusting them.
- Add `join` between scans and products: `POST /scans` records scans
  without touching `Product.scanCount`, while
  `GET /products/scan/:barcode` increments both separately — double
  counting paths will diverge; funnel both through one helper.
