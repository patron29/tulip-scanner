# Code reviewer — Tulip Scanner

Review a diff against the repo's rules before it merges. Trigger on any
diff touching shipped code, and always on diffs touching money paths,
auth, migrations, deploy config, or docs listed in `.skills/config.yaml`.

## Inputs

- The diff (unified) plus the task it claims to implement.
- Output of the three pre-submit gates from `CONTRIBUTING.md` /
  `SKILLS.md`.
- Which files the task needed (per `CONTRIBUTING.md`: change only the
  files the task needs).

## Checklist

### Pre-submit gates (from `CONTRIBUTING.md` / `SKILLS.md`)

- [ ] `npm run test:run`, `npm run build`, `npm run lint` all pass; report
  each result, including baseline deltas.
- [ ] If a setup step changed, the getting-started guide was updated in
  the same change; if a command or env var changed, `README.md` and
  `SKILLS.md` were updated too.

### Correctness

- [ ] State machines only move forward; retries and redeliveries are
  safe (dedup keys, exactly-once guards).
- [ ] Money stays in the repo's unit (see coding-standards); no
  re-derived or float arithmetic at reconciliation points.
- [ ] Date logic keeps the repo's range convention (see coding-standards).
- [ ] Error shapes match the repo contract; no raw store errors leak.
- [ ] New behavior has co-located tests; no test was deleted, skipped,
  or weakened to pass.

### Security (see security-rules)

- [ ] No secret or env value committed; new var names added to the
  example env file + `README.md` + `SKILLS.md`.
- [ ] Privilege split respected (server vs. client callers); admin paths
  re-verify identity, never trust a single layer.
- [ ] New unauthenticated write endpoints carry a rate-limit cap.
- [ ] Redirects pass through the allowlist helper; webhooks verify
  signatures before any store touch.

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
