# Code reviewer — tulip-backend

Review a diff against the repo's rules before it merges. Trigger on any
diff touching shipped code, and always on diffs touching auth, tier/scan
limits, route mounts, DB config, or docs listed in `.skills/config.yaml`.

## Inputs

- The diff (unified) plus the task it claims to implement.
- Output of the three pre-submit gates from `SKILLS.md`.
- Which files the task needed (per coding-standards: change only the
  files the task needs).

## Checklist

### Pre-submit gates (from `SKILLS.md`)

- [ ] `npm test` (connection probe), `./test-api.sh` (endpoint smoke),
  `npx jest` (Jest suite) all pass; report each result, including
  baseline deltas. There is no lint or build gate in this repo.
- [ ] If a setup step changed, `SETUP_GUIDE.md`/`README.md` was updated in
  the same change; if a command or env var changed, `README.md` and
  `SKILLS.md` were updated too.

### Correctness

- [ ] Scan-limit logic uses the `User` model helpers (`canScan`,
  `getScansRemaining`, `incrementScans`, `resetMonthlyScans`) — no new
  hard-coded `5`/`100` limits; free 5 / basic 100 / premium unlimited
  preserved.
- [ ] Auth uses the shared `middleware/auth.js` guard; no local
  `verifyToken` copies; tokens carry `userId` and routes read
  `req.userId`, never a client-supplied id.
- [ ] Error shapes match the repo contract (`{ success, message, data }`);
  no raw Mongoose/Mongo errors leak to clients.
- [ ] New behavior has tests in `tests/api.test.js`; no test was deleted,
  skipped, or weakened to pass.
- [ ] No deprecated Mongoose options added (`useNewUrlParser`,
  `useUnifiedTopology`); no new outbound SDKs or external fetches outside
  `routes/products.js`.

### Security (see security-rules)

- [ ] No secret or env value committed; new var names added to `README.md`
  + `SKILLS.md`.
- [ ] No new unauthenticated route reading/writing user data; CORS still
  locked to `FRONTEND_URL`.
- [ ] `PUT /upgrade` and social-login trust gaps not extended; new
  unauthenticated write endpoints flagged for a rate-limit cap.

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
