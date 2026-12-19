# Testing guidelines — tulip-scanner-app

## Test placement (required)

- Suites live in `src/tests/` (11 files: App, AuthContext,
  barcodeScanner, ErrorBoundary, helpers, productService, sanitize,
  ScannerScreen, settings, textUtils, validation) plus
  `src/RootApp.test.jsx` at the `src/` root. New tests go in
  `src/tests/` alongside them, matching the existing naming.
- Setup file: `src/setupTests.js` (declared in `vite.config.js`
  `test.setupFiles`). Reuse it; do not add a second harness.
- New or changed logic ships its test in the same change.

## Runner setup and available mocks

- Runner: Vitest 4 + React Testing Library + jsdom; config is the
  `test` key in `vite.config.js`: `globals: true`, `environment:
  jsdom`, `setupFiles: ./src/setupTests.js`, `css: false`.
- ESLint test override (`eslint.config.js`) declares the Vitest globals
  (`vi`, `describe`, `it`, `test`, `expect`, before/after hooks) as
  readonly for `src/**/*.test.{js,jsx}`, `src/setupTests.js`, and
  `src/tests/**`.
- Coverage: `npm run test:coverage` (`vitest run --coverage`, v8
  provider, `text` + `html` reporters; excludes `src/setupTests.js`
  and `**/*.test.{js,jsx}`).
- Commands: `npm test` (watch mode), `npm run test:run` (run once —
  CI uses this), `npm run test:coverage` (coverage). All from
  `package.json`. Never hit the real backend from tests; use
  `src/services/mockData.js` and mocks.

- API tests: `server/**/*.test.js`, run with `npm run test:api` (Jest, with an
  in-memory MongoDB). They never need a running database.

## What to cover per area

- Scan pipeline: `processBarcode` branches (camera/manual/demo funnel),
  `canScan` gating, backend `_scanInfo` sync vs. local-decrement
  fallback, per-user state cleared on logout/account switch.
- Services: auth (login/register/logout, tier upgrade, disabled
  socialLogin stub stays disabled), product/price/scan clients through
  their public contracts, `barcodeScanner` wrapper API.
- Utils: validation (incl. rate-limit UX hints), sanitize, settings,
  tierConfig, textUtils, helpers.
- Components: rendered output, key interactions, navigation title/focus
  updates, modal focus trap, upgrade-gating copy.

## Baseline

- Baseline (verified Dec 12, 2026 by inspection, not by running):
  **12 suites (`src/tests/` + `src/RootApp.test.jsx`); README says 84
  tests; last full-run result TODO(owner).**
  Run the full gate before submitting: `npm run lint`,
  `npm run test:run`, `npm run build` — all must pass (mirrors CI).
- Keep the baseline green — do not delete or skip tests to make a suite
  pass.

## Integration tests

- There is no separate e2e harness. Flow-level coverage (scan →
  product → prices → coupons → save) lives as Vitest suites in
  `src/tests/` and runs with `npm run test:run`. Extend that harness;
  do not add a second one.

## Skipped-test policy

- Skips are exceptional: each needs an owner-confirmed reason recorded
  next to it. No intentional skips are currently recorded —
  TODO(owner) to confirm.
