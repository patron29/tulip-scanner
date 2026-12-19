# Security rules — Tulip Scanner

## Data access and privilege split

- How reads/writes are authorized (example: RLS deny-by-default, all
  writes server-side via a secret key; anon key cannot touch core tables).
- Client privilege levels: which client/caller does what, and the
  factory or helper that enforces the split.
- Admin identity: mechanism + allowlist, enforced where (example:
  Supabase Auth + `ADMIN_EMAILS`, enforced in request middleware over
  `/admin/*` and `/api/admin/*`).
- Session checks must revalidate server-side; never trust client
  assertions. Cookie/session hardening rules, if any.

## No secrets in the repo

- Never commit secrets or env values. Local secret file is gitignored;
  the example env file carries names only, with empty values.
- New env var: add the name (only) to the example file and document it
  in `README.md` and `SKILLS.md` in the same change.

## Rate limits

- Limiter mechanism (`server/middleware (auth + rate limiting)`): algorithm, key scheme,
  what the result carries, per-instance caveats.
- Per-endpoint table (route, max, window, key). New unauthenticated
  write endpoints must add a cap in the same change.

## Secret comparison

- Compare shared secrets with a constant-time function (example:
  `timingSafeEqual`), never `===`. Fail closed when the secret is unset
  or lengths differ.

## Redirects and open redirects

- Redirect targets after login (or similar flows) pass through an
  allowlist helper (example: `sanitizeNextPath` accepts exactly
  `/admin` or `/admin/*`, falls back to a safe default). Every consumer
  of the redirect parameter must use it.

## Webhook / callback verification

- Route, secrets, and verification implementation (example: read the
  signature header, verify against the raw body, reject before any
  store touch).

## Scheduled-job auth

- Jobs are publicly addressable but bearer-gated (example:
  `CRON_SECRET` verified with the constant-time helper). Schedules live
  in `none — no cron jobs`; see `.skills/config.yaml`.

## Security headers

- Headers set in `Backend env (MONGODB_URI, JWT_SECRET, FRONTEND_URL) stays server-side only; never prefix secrets with VITE_.`, global and per-route. Note any
  deliberately missing control (example: no CSP by design) and what to
  check before adding it. Never weaken existing headers.

## PII care

- Rule from the code: where user PII may appear (gated views, emails)
  and where it must never appear (public feeds, logs, client bundles).
  Log IDs and scopes, never PII blobs. Private token URLs stay
  unguessable and noindexed.
