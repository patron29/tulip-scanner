# tulip-backend — project skill playbook

Working playbook for an agent opening the tulip-backend repo
(`patron29/tulip-backend`, branch `main`). There is no `AGENTS.md`;
start with `README.md` + `START_HERE.md`, then this playbook. Prime
source: `.muse/skills/tulip-backend/SKILL.md` (spot-checked against the
repo; claims verified below).

## What it is

Express + MongoDB (Mongoose) REST API for Tulip, a barcode-scanning
price-comparison app: email/social auth with JWT, tiered monthly scan
limits (free 5 / basic 100 / premium unlimited), scan history, and a
product catalogue with Open Food Facts fallback lookup. Local checkout:
`tulip-backend/`.

## Stack

Node >= 16 (engines) + Express 4 + Mongoose 8 + JWT (`jsonwebtoken`)
+ `bcryptjs` + `cors` + `dotenv`; dev: `nodemon`, Jest 30 +
`supertest` + `@types/jest` (all verified in `package.json`). No
TypeScript, no lint config, no CI.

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
middleware/auth.js    # JWT Bearer guard: decoded.userId -> req.userId + req.user
models/User.js        # email/pass/name, tier, scansThisMonth, googleId/appleId,
                      # savedProducts; matchPassword/comparePassword, canScan,
                      # getScansRemaining, incrementScans, resetMonthlyScans
models/Scan.js        # userId, barcode, productName, scannedAt, prices[]
models/Product.js     # barcode (unique), name/brand/category, nutritionFacts,
                      # prices[], scanCount; text index on name+brand
routes/auth.js        # POST signup/login/google/apple; GET me; PUT upgrade/downgrade
routes/scans.js       # POST /; GET /history (limit 50); GET/DELETE /:id
routes/products.js    # GET /scan/:barcode, /search, /saved; POST|DELETE /save/:id
routes/users.js       # EMPTY (0 bytes, verified) and not mounted — dead file
tests/api.test.js     # supertest suite: health/auth/products/scans/tiers/social
tests/setup.js        # NODE_ENV=test, test JWT secret, MONGODB_TEST_URI, helpers
scripts/seed-products.js  # sample products (Coca-Cola, Doritos, Cheerios, Tide, Charmin)
scripts/reset-db.js       # database reset (destructive)
test-connection.js / setup-check.js  # npm test / npm run setup targets
setup.sh / setup.bat / start-dev.sh / test-api.sh  # automation + helpers
README.md / START_HERE.md / SETUP_GUIDE.md / AUTOMATION_OVERVIEW.md  # docs
```

Mounted routes: `/api/auth`, `/api/scans`, `/api/products`,
`GET /api/health` only (verified in `server.js`). `routes/users.js` is
mounted nowhere.

## Bootstrap (agent run steps)

1. Read `README.md`, `START_HERE.md`, this playbook; `git status` clean.
2. `npm install`. Do NOT run `npm run db:reset` unasked (destructive).
3. Ensure MongoDB reachable (local `mongodb://localhost:27017/tulip`
   or Atlas) and `.env` present with the six names above.
4. `npm run setup`, then `npm test` (connection check).
5. `npm run dev`, then `./test-api.sh` smoke test in a second shell.
6. `npx jest` for the Jest suite — expect failures on the known contract
   mismatches (see bug-analysis prompt); do not "fix" tests by weakening
   assertions, fix code or tests per the owner's call.
7. Before submitting: re-run `npm test`, `./test-api.sh`, `npx jest`.

## Known issues (verified by opening the files)

- BREAKING (verified in `routes/products.js` lines 9-30): local
  `verifyToken` references `jwt` without requiring `jsonwebtoken` and
  reads `decoded.id` while tokens carry `userId` — every
  `/api/products/*` route 500s/401s. Delete the local copy and use
  `middleware/auth.js` like the other routers.
- Products contract drift (verified: router vs `README.md` + suite):
  docs/tests expect `GET /api/products/:barcode` returning
  `{ success, data }`, but the router only serves `/scan/:barcode` with
  a different shape. Owner call which side moves.
- Scans contract drift (verified: suite vs `routes/scans.js`): suite
  expects `POST /api/scans` → 200 (code returns 201) and history `data`
  as a bare array (code returns `{ scans, count }`). Owner call.
- Missing hardening per `README.md`'s own prod list: no rate limiting,
  no `helmet`, no validation library (hand-rolled checks in
  `routes/auth.js` only), `PUT /upgrade` grants paid tiers with no
  payment hook. Social login trusts client-supplied `googleId`/`appleId`
  with no token verification against Google/Apple.
- Deprecated Mongoose options (`useNewUrlParser`, `useUnifiedTopology`)
  linger in `config/db.js` and `tests/api.test.js` (verified) — no-ops
  with warnings under Mongoose 8.
