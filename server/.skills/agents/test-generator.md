# Test generator — tulip-backend

Author tests for new behavior in the repo's Jest + supertest suite.
Trigger when a change adds or alters an endpoint, model method, guard, or
scan-limit rule.

## Inputs

- The diff or feature description to cover.
- The existing suite `tests/api.test.js` and helpers in `tests/setup.js`.
- Which `describe` block the new tests belong to (or the new block name).

## Checklist

- [ ] New tests live in `tests/api.test.js`, following the existing
  `describe`/`test` structure and the `{ success, data }` envelope
  assertions with exact status codes.
- [ ] Unique fixtures via `global.testHelpers.randomEmail()` /
  `randomBarcode()`; no hard-coded emails that re-runs would collide with.
- [ ] Auth tests send a real Bearer JWT from a signed-up user; guard tests
  cover missing, invalid, and expired tokens (the three 401 branches in
  `middleware/auth.js`).
- [ ] Tier/limit tests cover the boundary: free 5th vs 6th scan, basic
  100th vs 101st, premium unlimited.
- [ ] Tests touch only `MONGODB_TEST_URI`/`tulip_test` (never production);
  new models/collections are cleaned in `afterAll` alongside
  `User`/`Product`.
- [ ] Suite run proves the result: `npx jest` (with local MongoDB up);
  coverage stays above the 70% global thresholds (`npx jest --coverage`).

## Output format

Return:

1. `Tests added`: file + `describe`/`test` names added or changed.
2. `Run`: the exact `npx jest` invocation and its result (pass/fail
   counts); failures quoted verbatim.
3. `Gaps`: behaviors left untested and why, each marked `TODO(owner)` if
   it needs an owner decision (e.g. known contract mismatches on
   `POST /api/scans` status, history shape, `GET /api/products/:barcode`).

## Must not

- Do not weaken, skip, or delete existing assertions to make the suite
  pass; known contract mismatches are owner calls.
- Do not run `npm run db:reset` or point tests at the production database.
- Do not invent commands or env names; mark anything uncertain as
  `TODO(owner)`.
