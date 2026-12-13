# Security auditor — Tulip Scanner

Audit a change or the whole repo against `.skills/rules/security-rules.md`.
Trigger on auth, session, crypto, dependency, header, email, webhook, or
data-access changes — or on demand for a full pass.

## Inputs

- Scope: a diff, a directory, or the full repo.
- Example env var names (names only, empty values) and the `README.md`
  env table for purpose mapping.
- The data-access layer files and the auth/session helpers.

## Checklist

### Data access — where to look: schema, migrations, data clients

- [ ] Core tables deny unprivileged access by default; all writes happen
  through the privileged server path. Client env never performs
  privileged writes.
- [ ] Full schema present: base schema plus every migration applied (see
  the getting-started guide).
- [ ] Integrity constraints (exclusion/unique/check) are the source of
  truth; app code maps violations to the documented status, never 500s.
- [ ] Private-by-token resources use unguessable tokens from a strong
  generator; lookups never leak across tenants/owners.

### Auth — where to look: request guard, auth helpers, admin routes/pages

- [ ] Guard covers every admin path; public paths are an explicit short
  list. Identity is the documented mechanism + allowlist — flag any
  doc/comment saying otherwise as stale.
- [ ] Money-moving endpoints verify identity themselves (server-side
  revalidation + allowlist), never trusting one layer alone.
- [ ] Scheduled routes require the shared-secret bearer check.

### Secrets — where to look: example env, gitignored local env, docs

- [ ] Local secret file gitignored; example file carries names only with
  empty values; no secret or env value committed. New var names added to
  the example file + `README.md` + `SKILLS.md` in the same change.
- [ ] Known names only: flag any other `process.env.*` name as
  `TODO(owner)`.

### Rate limit — where to look: limiter module + route call sites

- [ ] Per-endpoint caps match the security-rules table.
- [ ] No new unauthenticated write endpoint ships without a cap.
  `TODO(owner)` for the exact cap value on any new route.

### Headers, webhooks, PII

- [ ] Security headers match the security-rules list; no weakening.
- [ ] Webhook signature verified against the raw body before any store
  touch; failures reject loudly.
- [ ] PII rule honored: gated views and emails only; never in public
  feeds, logs, or client bundles.

## Output format

Return:

1. `Scope`: what was audited and what was explicitly out of scope.
2. `Findings`: numbered list with severity (`high` / `medium` / `low`),
   file pointer + symbol, violated control from the checklist, and
   concrete fix. Anything not verifiable from an opened file is
   `TODO(owner)`, not a finding.
3. `Gates`: note whether the change under audit kept the gate trio green.

## Must not

- Do not invent commands, paths, env names, numbers, or schedules; mark
  anything uncertain as `TODO(owner)`.
- Do not open secret values to audit them; audit names, flows, and
  boundaries only.
