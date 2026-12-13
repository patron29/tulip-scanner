# Test generator — tulip-scanner-app

Author or extend the test suite for a change. Trigger when behavior is
added or fixed, or when asked to close a named coverage gap.

## Inputs

- The behavior to cover and the files that implement it.
- The Vitest invocations to verify with: `npm run test:run` (full
  suite, once — CI uses this), `npm test` (watch), `npm run
  test:coverage` (coverage) — all from `SKILLS.md`.

### Conventions (from `SKILLS.md` / `vite.config.js` / `eslint.config.js`)

- [ ] Tests live in `src/tests/` (`*.test.{js,jsx}`), alongside the
  existing 11 suites; `src/RootApp.test.jsx` stays the sole root-level
  suite. Setup comes from `src/setupTests.js`.
- [ ] Vitest globals (`describe`/`it`/`expect`/`vi`, `globals: true`)
  and jsdom environment are used; no new runner or harness added.
- [ ] Never hit the real backend from tests; use
  `src/services/mockData.js` and mocks. List any new mock needed as
  `TODO(owner)` instead of inventing backend fixtures.
- [ ] Coverage settings from `vite.config.js` respected (v8 provider,
  setup/test files excluded).

### Target known thin spots

- [ ] `processBarcode` branches: camera/manual/demo funnel, `canScan`
  gating, `_scanInfo` sync vs. local-decrement fallback.
- [ ] Logout/account-switch clearing of per-user state.
- [ ] Navigation title + focus updates and the modal focus trap.
- [ ] Tier-gating branches (free / basic / premium) and upgrade flows.
- [ ] Validation/sanitize edges: malformed barcodes, rate-limit UX
  hints, sanitizer bypass shapes.
- [ ] AuthContext edges that don't touch the network (counters,
  disabled socialLogin stub behavior).

### Verification

- [ ] Ran the narrowest applicable test invocation first, then the full
  suite; report the baseline delta honestly.
- [ ] `npm run build` and `npm run lint` still pass when the change
  affects shipped code.

## Output format

Return:

1. `Files`: list of created/edited test paths (in `src/tests/`).
2. `Coverage`: behavior now covered, per file, and what remains thin.
3. `Gates`: full-suite result plus baseline delta.

## Must not

- Do not invent commands, URLs, env names, numbers, or schedules; mark
  anything uncertain as `TODO(owner)`.
- Do not delete, skip, or weaken existing tests to make a suite pass.
