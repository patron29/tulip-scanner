# Coding standards — tulip-backend

Always-on rules for every change. Each rule below traces to a real repo
file; there is no lint config or TypeScript in this repo.

## Language and strictness

- Language: plain JavaScript (CommonJS `require`), Node >= 16 per
  `package.json` engines (file: `package.json`). No TypeScript, no Babel,
  no build step — keep it that way unless the owner decides otherwise.
- No lint gate exists (no eslint/prettier config in the repo). Match the
  surrounding file style by hand: 2-space indent, single quotes,
  semicolons, `// file header` comment on route/model files.
- Change only the files the task needs. No re-architecting, renames, or
  migrations as a side effect.

## Imports and module layout

- Layout (from `server.js` plus the directory listing): `server.js` is the
  app entry (CORS, JSON body parsing, route mounts, `/api/health`, error
  + 404 handlers, exports `app`); `config/db.js` holds `connectDB()`;
  `middleware/auth.js` holds the JWT auth guard; `models/` holds Mongoose
  schemas (`User.js`, `Scan.js`, `Product.js`); `routes/` holds Express
  routers mounted at `/api/auth`, `/api/scans`, `/api/products`;
  `scripts/` holds one-shot DB scripts; `tests/` holds the Jest suite.
- New modules go in the matching directory: new endpoints in the existing
  router for that resource, new schemas in `models/`, shared guards in
  `middleware/`. Do not create parallel homes (no second auth helper).
- Auth boundary: every router except the health check must use the shared
  guard `middleware/auth.js` (`req.userId` + `req.user`, tokens carry
  `userId`). Never copy a local `verifyToken` into a router —
  `routes/products.js` currently carries a broken local copy (references
  `jwt` without requiring `jsonwebtoken`, reads `decoded.id` while tokens
  carry `userId`); delete it and use `middleware/auth.js`.

## Domain conventions

Declare each convention the codebase follows, with file evidence:

- **API envelope:** JSON `{ success: bool, message?: string, data?: any }`
  (see `server.js` health/404/error handlers, `middleware/auth.js`,
  `routes/auth.js`). New endpoints must return this envelope; never leak
  raw Mongoose/Mongo errors to clients — log details server-side and
  return a generic message.
- **Scan limits:** tiered monthly limits enforced in code — free 5, basic
  100, premium unlimited (see `models/User.js` `canScan` /
  `getScansRemaining` / `incrementScans` / `resetMonthlyScans`, and the
  checks in `routes/products.js` `/scan/:barcode` and `routes/scans.js`).
  Keep limits in one place per model; do not hard-code `5`/`100` at new
  call sites — use the `User` model helpers.
- **Dates:** `scannedAt` defaults to now (`models/Scan.js`);
  `lastScanReset` tracks the monthly reset window (`models/User.js`).
  Store UTC dates; format for display only at the edge.
- **Logging:** server code logs details with `console.error` on failures
  (see `server.js` error handler, `config/db.js`). Never log secrets,
  tokens, or full PII (emails, password hashes).
- **Dead code:** `routes/users.js` is 0 bytes and mounted nowhere in
  `server.js` — do not import or mount it; delete or implement it only on
  explicit owner request.

## Third-party usage limits

- Mongoose 8 only (`config/db.js`, `models/*`). Do not add deprecated
  connection options (`useNewUrlParser`, `useUnifiedTopology` are no-ops
  under Mongoose 8; they still linger in `config/db.js` and
  `tests/api.test.js` — remove on touch, do not copy).
- `jsonwebtoken` for JWT only, verified server-side in `middleware/auth.js`
  with `process.env.JWT_SECRET`. Social login (`POST /api/auth/google`,
  `POST /api/auth/apple` in `routes/auth.js`) currently trusts
  client-supplied `googleId`/`appleId` with no ID-token verification —
  do not extend this pattern; verification is an owner decision.
- External product lookup fallback lives in `routes/products.js`
  (`fetchFromExternalAPI`, Open Food Facts). Keep external fetches inside
  that route module; no new outbound SDKs without owner approval.
- CORS is locked to `process.env.FRONTEND_URL` (default
  `http://localhost:3000`) in `server.js` — do not open it to `*`.
