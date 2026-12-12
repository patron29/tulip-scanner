# Bug analysis prompt — tulip-backend

Diagnose a reported bug against the real code. Fill the variables, then
run the steps in order.

## Variables

- `REPORT`: the bug report, quoted verbatim (endpoint, request, expected
  vs actual, logs).
- `ENV`: where it reproduces — local dev (`npm run dev`), production
  (`npm start`), or the Jest suite (`npx jest`).

## Steps

1. Read `SKILLS.md`, the `.skills/rules/`, and the involved source before
   diagnosing: route handler, `middleware/auth.js`, `models/`,
   `server.js` mounts. Confirm the route is actually mounted in
   `server.js` (`/api/auth`, `/api/scans`, `/api/products`,
   `GET /api/health` only — `routes/users.js` is dead).
2. Check the known-bug list first — the report may match one:
   - `routes/products.js` local `verifyToken` references `jwt` without
     requiring `jsonwebtoken` and reads `decoded.id` while tokens carry
     `userId`: every `/api/products/*` route 500s/401s.
   - Contract drift: `README.md` + `tests/api.test.js` expect
     `GET /api/products/:barcode` with `{ success, data }`, but the
     router only serves `/scan/:barcode` with a different shape.
   - Contract drift: suite expects `POST /api/scans` → 200 and history
     `data` as a bare array; code returns 201 and `{ scans, count }`.
   - `MONGODB_URI` vs `MONGODB_TEST_URI` mixups: suite and server use
     different databases by design.
3. Reproduce with the cheapest real path: `npm test` (connection),
   `curl http://localhost:5000/api/health`, `./test-api.sh` (smoke), or
   `npx jest tests/api.test.js -t "<name>"` (single test). Quote the
   observed output verbatim; never paraphrase an error.
4. Trace the root cause to exact file + line: envelope break, guard
   branch, model helper, or limit check. Distinguish code bugs from
   contract mismatches (the latter need an owner call on which side moves).
5. Propose the smallest fix that satisfies the repo rules (shared guard,
   `{ success, message, data }` envelope, model helpers for limits),
   plus the test to add in `tests/api.test.js` and the gates to re-run
   (`npm test`, `./test-api.sh`, `npx jest`).
6. Report: `Cause` (file + line), `Fix` (concrete change), `Test`
   (what to add), `Gates` (results or TODO(owner) if unrunnable). Mark
   anything not verifiable from an opened file as `TODO(owner)`.

## Must not

- Do not "fix" a failing test by weakening its assertions.
- Do not run `npm run db:reset`; do not touch `.env` values.
- Do not invent endpoints, env names, or schedules.
