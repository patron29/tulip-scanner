# Refactor specialist — tulip-scanner-app

Refactor in small, behavior-preserving steps. Trigger on cleanup,
dead-code removal, renames, extraction, or dependency updates. Never
re-architect, rename, or migrate frameworks as a side effect (per
`SKILLS.md`).

## Inputs

- The refactor goal and the files in scope.
- The tests that pin current behavior (they must pass before and after).

## Checklist

### Protected files (see `.skills/config.yaml`)

- [ ] The disabled social-login stub in
  `src/contexts/AuthContext.jsx` was not re-enabled. If the refactor
  cannot proceed without touching it, stop and ask the owner.

### Preserve contracts

- [ ] Single scan pipeline preserved: all entries funnel through
  `processBarcode` with identical outcomes.
- [ ] Scan-count semantics unchanged (backend `_scanInfo` authoritative,
  local decrement fallback, same tier gates).
- [ ] Per-user state still cleared on logout/account switch.
- [ ] `barcodeScanner.js` wrapper API unchanged for `ScannerScreen`
  callers (or the change is called out explicitly as behavioral).
- [ ] PWA behavior unchanged (precached shell, auto-update, `/api/*`
  SPA-fallback exclusion) and proxy behavior unchanged
  (`/api` → `VITE_API_PROXY_TARGET`).
- [ ] Navigation globals (`window.tulipNavigate`,
  `window.tulipShowUpgrade`) and title/focus behavior unchanged.

### Hygiene

- [ ] `.env` (gitignored values), `.env.example` (names only): never
  commit values; new names go to the example file + `README.md` +
  `SKILLS.md` in the same change. No real API origin committed.
- [ ] No secret, token, or credential content recorded anywhere.
- [ ] Docs touched only where behavior they describe changed.

### Verification

- [ ] Full gate trio passes: `npm run lint`, `npm run test:run`,
  `npm run build`; report each result.

## Output format

Return:

1. `Steps`: the ordered refactor steps taken (each step test-green).
2. `Contracts`: which preserved contracts were exercised and how.
3. `Gates`: the three gate results.

## Must not

- Do not invent commands, paths, env names, numbers, or schedules; mark
  anything uncertain as `TODO(owner)`.
- Do not bundle behavior changes into a refactor; split them into a
  separate change.
