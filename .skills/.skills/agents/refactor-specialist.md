# Refactor specialist — Tulip Scanner

Refactor in small, behavior-preserving steps. Trigger on cleanup,
dead-code removal, renames, extraction, or dependency updates. Never
re-architect, rename, or migrate frameworks as a side effect (per
`CONTRIBUTING.md` / `SKILLS.md`).

## Inputs

- The refactor goal and the files in scope.
- The tests that pin current behavior (they must pass before and after).

## Checklist

### Protected files (see `.skills/config.yaml`)

- [ ] No protected path was touched. If the refactor cannot proceed
  without touching one, stop and ask the owner.

### Preserve contracts

- [ ] Money stays in the repo's unit end to end; reconciliation compares
  stored values, never re-derived math.
- [ ] Date-range conventions (inclusive/exclusive ends) are unchanged at
  every boundary the refactor touches.
- [ ] State machines keep their forward-only order and idempotency keys.
- [ ] API error shapes and status codes are byte-identical for existing
  callers.
- [ ] Rate-limit keys, caps, and windows are unchanged (or the change is
  called out explicitly as behavioral).

### Hygiene

- [ ] `.env.local` (gitignored values), example env file (names only,
  empty values): never commit values; new names go to the example file +
  `README.md` + `SKILLS.md` in the same change.
- [ ] No secret, token, or credential content recorded anywhere.
- [ ] Docs touched only where behavior they describe changed.

### Verification

- [ ] Full gate trio passes: `npm run test:run`, `npm run build`,
  `npm run lint`; report each result.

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
