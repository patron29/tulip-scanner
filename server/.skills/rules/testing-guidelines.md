# Testing guidelines — tulip-backend

Always-on testing rules. The suite is Jest 30 + supertest 7 hitting the
real Express app with a real local MongoDB test database.

## Layout and config

- Suite lives in `tests/`: `tests/api.test.js` (supertest suite covering
  health/auth/products/scans/tiers/social) and `tests/setup.js`
  (sets `NODE_ENV=test`, test `JWT_SECRET`, `MONGODB_TEST_URI`, jest
  timeout 10000, `global.testHelpers` with `randomEmail`/`randomBarcode`).
- Config: `jest.config.js` — `testEnvironment: node`,
  `testMatch: **/tests/**/*.test.js`,
  `setupFilesAfterEnv: <rootDir>/tests/setup.js`, coverage from
  `routes/`, `models/`, `middleware/`, `config/` with a 70% global
  threshold (branches/functions/lines/statements).
- `server.js` skips DB connect and `listen` when `NODE_ENV=test` and
  exports `app` for supertest; the suite connects to
  `MONGODB_TEST_URI` (default `mongodb://localhost:27017/tulip_test`)
  in `beforeAll` and wipes `User`/`Product` plus closes the connection
  in `afterAll`.

## Commands

- `npx jest` — the ONLY way to run the Jest suite. `npm test` runs
  `node test-connection.js` (MongoDB/connection probe), NOT Jest.
- `npx jest --coverage` — coverage report against the 70% thresholds.
- `npx jest tests/api.test.js -t "<name>"` — run one suite/test by name.
- Local MongoDB must be reachable (`mongodb://localhost:27017/tulip_test`)
  or the suite cannot run; `./test-api.sh` needs a running dev server
  (`npm run dev`) instead.

## Conventions

- New behavior gets co-located tests in `tests/api.test.js` following the
  existing `describe` blocks (Health Check, Authentication, ...). Use
  `global.testHelpers.randomEmail()` for unique users; never hard-code an
  email that a re-run would collide with.
- Assert the `{ success, data }` envelope and exact status codes. Known
  contract mismatches are owner calls, not test bugs to paper over: the
  suite expects `POST /api/scans` → 200 (code returns 201) and history
  `data` as a bare array (code returns `{ scans, count }`); the suite
  and `README.md` expect `GET /api/products/:barcode` (router only serves
  `/scan/:barcode` with a different shape). Do not "fix" these by
  weakening assertions — align one side per the owner's call.
- Never delete, skip, or weaken a test to make the suite pass.
- Never touch the production database from tests: only
  `MONGODB_TEST_URI`/`tulip_test`. Never run `npm run db:reset` as part
  of testing — it wipes ALL data.
