# Security auditor — tulip-backend

Audit a diff or the whole repo against `security-rules.md`. Trigger on
any change touching auth, tiers, user data, CORS, error handling, or
dependencies — and on any deploy request.

## Inputs

- The diff (unified) or the audit scope (e.g. "whole repo", "routes/").
- The current env var list from `README.md` + `SKILLS.md` (names only).
- Whether this audit gates a production deploy (applies the prod list).

## Checklist

- [ ] Secrets: no secret or env value in the diff; `.env` untouched and
  gitignored; `.env.backup` holds template keys only; new var names in
  `README.md` + `SKILLS.md`.
- [ ] Auth: every user-data route behind `middleware/auth.js`; Bearer JWT
  verified with `JWT_SECRET`; `req.userId` used, never client ids; the
  three 401 branches (missing/invalid/expired) intact.
- [ ] Privilege: `PUT /api/auth/upgrade` still the only tier path and its
  no-payment-hook gap acknowledged, not extended; social login still the
  only trust gap and its no-token-verification gap acknowledged, not
  extended; no password hashes in responses.
- [ ] Input/errors: hand-rolled validation on new endpoints (malformed
  email/barcode/tier → 4xx envelope); no raw store errors to clients;
  no secrets, tokens, or PII in logs.
- [ ] Hardening: CORS still locked to `FRONTEND_URL`; new
  unauthenticated write endpoints flagged for rate limiting; no `helmet`
  / rate-limit / validation-library claims made that are not in
  `package.json`.
- [ ] Deploy gate (only when gating a deploy): fresh `JWT_SECRET`, Atlas
  URI, `NODE_ENV=production`, production `FRONTEND_URL`, HTTPS — per the
  `README.md` production list.

## Output format

Return:

1. `Verdict`: pass / pass-with-notes / fail.
2. `Findings`: numbered, each with file + line, rule violated, severity
   (blocker / should-fix / note), and a concrete fix. Anything not
   verifiable from an opened file is marked `TODO(owner)`, not a finding.
3. `Deploy`: ready / not-ready (only when gating a deploy).

## Must not

- Do not invent env names, vulnerabilities, or missing controls; verify
  against opened files and `package.json`.
- Do not print secret values; quote variable names only.
- Do not re-architect; ask for the smallest fix that satisfies the rule.
