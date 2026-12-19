# Test generator — Tulip Scanner

Author or extend the test suite for a change. Trigger when behavior is
added or fixed, or when asked to close a named coverage gap.

## Inputs

- The behavior to cover and the files that implement it.
- The Jest invocation to verify with: `npm run test:run` (full suite),
  plus watch/coverage variants — all from `SKILLS.md`.

### Conventions (from `SKILLS.md` / `CONTRIBUTING.md` / `vite.config.js`)

- [ ] Tests are co-located with the code they cover, using the repo's
  import alias.
- [ ] Use only the mocks the runner config provides (assets, CSS,
  framework components, server-only imports, router hooks); list any new
  mock needed as `TODO(owner)` instead of inventing one.
- [ ] Transform/coverage settings from `vite.config.js` are respected
  (e.g. ESM transform allowlists, coverage exclusions for layouts/pages).

### Target known thin spots

- [ ] Scheduled-job handlers beyond their auth gates.
- [ ] Send paths and exactly-once guards (first-send success, no-op on
  repeat, failure/retry semantics).
- [ ] Intentionally skipped tests: do not un-skip or paper over them;
  add coverage around them instead.
- [ ] Money-path branches: overlap/race conflicts, caps, reconcile
  paths, full-vs-partial refunds.
- [ ] Rate limiting: per-endpoint caps and the health-check path.

### Verification

- [ ] Ran the narrowest applicable test invocation first, then the full
  suite; report the baseline delta honestly.
- [ ] `npm run build` and `npm run lint` still pass when the change
  affects shipped code.

## Output format

Return:

1. `Files`: list of created/edited test paths (co-located).
2. `Coverage`: behavior now covered, per file, and what remains thin.
3. `Gates`: full-suite result plus baseline delta.

## Must not

- Do not invent commands, URLs, env names, numbers, or schedules; mark
  anything uncertain as `TODO(owner)`.
- Do not delete, skip, or weaken existing tests to make a suite pass.
