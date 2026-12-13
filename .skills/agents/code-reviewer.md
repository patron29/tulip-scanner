# Code reviewer — tulip-scanner-app

Review a diff against the repo's rules before it merges. Trigger on any
diff touching shipped code, and always on diffs touching auth, the scan
pipeline, PWA/proxy config, or docs listed in `.skills/config.yaml`.

## Inputs

- The diff (unified) plus the task it claims to implement.
- Output of the three pre-submit gates from `SKILLS.md` (mirrors CI).
- Which files the task needed (per `SKILLS.md`: change only the files
  the task needs).

## Checklist

### Pre-submit gates (from `SKILLS.md` / CI)

- [ ] `npm run lint`, `npm run test:run`, `npm run build` all pass;
  report each result, including baseline deltas.
- [ ] If a setup step changed, the getting-started docs (`README.md` /
  `SETUP.md`) were updated in the same change; if a command or env var
  changed, `README.md` and `SKILLS.md` were updated too.
- [ ] Work stays on `revamp/modernize` unless the task says otherwise.

### Correctness

- [ ] All scan entries (camera, manual, demo) still funnel through
  `processBarcode`; scan-count sync keeps the backend-authoritative /
  local-fallback order.
- [ ] Per-user state still cleared on logout/account switch.
- [ ] Navigation title + focus updates preserved on every route; modals
  keep the focus trap. No new bare `alert()` calls.
- [ ] `.jsx`/`.js` file convention kept; no React Router added; no
  TypeScript added unasked.
- [ ] PWA shell intact (`public/manifest.json` source of truth,
  `manifest: false`, `/api/*` excluded from SPA fallback).
- [ ] New behavior has tests in `src/tests/`; no test was deleted,
  skipped, or weakened to pass.

### Security (see security-rules)

- [ ] No secret, token, or env value committed; new var names added to
  `.env.example` + `README.md` + `SKILLS.md`. No real API origin committed.
- [ ] Social login still disabled; no client-only password-reset flow.
- [ ] No token/PII in logs, URLs, or error copy; sanitize-before-render
  kept for user/barcode input.
- [ ] `VITE_SOURCEMAP=true` not enabled in committed config; dev-only
  proxy `secure: false` not extended anywhere.

## Output format

Return:

1. `Verdict`: approve / approve-with-nits / request-changes.
2. `Findings`: numbered, each with file + line, rule violated, and a
   concrete fix. Anything not verifiable from an opened file is marked
   `TODO(owner)`, not a finding.
3. `Gates`: the three gate results as reported or re-run.

## Must not

- Do not invent commands, URLs, env names, numbers, or schedules; mark
  anything uncertain as `TODO(owner)`.
- Do not re-architect in review comments; ask for the smallest fix that
  satisfies the rule.
