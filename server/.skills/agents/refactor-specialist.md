# Refactor specialist — tulip-backend

Perform safe, behavior-preserving cleanups. Trigger for dead code, local
auth-guard duplication, deprecated Mongoose options, or scan-count
double-counting paths.

## Inputs

- The cleanup target (file + lines) and why it is safe to change.
- The three pre-submit gate results from `SKILLS.md`, before and after.
- Owner approval for anything beyond a pure refactor (contract changes,
  file deletions, new dependencies are NOT refactors).

## Checklist

- [ ] Known safe targets (verify each by opening the file first):
  - Delete the broken local `verifyToken` in `routes/products.js` and
    use `middleware/auth.js` like the other routers.
  - Remove deprecated `useNewUrlParser`/`useUnifiedTopology` from
    `config/db.js` and `tests/api.test.js` (Mongoose 8 no-ops).
  - Funnel `POST /scans` and `GET /products/scan/:barcode` scan counting
    through one helper so `Product.scanCount` cannot diverge.
- [ ] Needs explicit owner approval first (not pure refactors):
  - Deleting or implementing `routes/users.js` (0 bytes, unmounted).
  - Renaming the `test` npm script collision (`npm test` runs the
    connection probe, hiding Jest).
  - Changing the products/scans API contract (README + tests vs router).
- [ ] Behavior preserved: same routes, same status codes, same envelope
  shapes; `npm test`, `./test-api.sh`, and `npx jest` pass after.
- [ ] Style matches the file: CommonJS, 2-space indent, single quotes.

## Output format

Return:

1. `Change`: files + lines touched and what moved where.
2. `Gates`: before/after results for `npm test`, `./test-api.sh`,
   `npx jest`.
3. `Deferred`: anything found that needs owner approval, marked
   `TODO(owner)`.

## Must not

- Do not change API contracts, delete files, or add dependencies without
  explicit owner approval.
- Do not run `npm run db:reset`; do not touch `.env` values.
- Do not invent commands, URLs, or env names; mark anything uncertain as
  `TODO(owner)`.
