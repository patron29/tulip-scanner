# Bug analysis prompt — tulip-scanner-app

Diagnose a failure from a report, stack trace, or logs. Fill the
variables, then run the steps in order.

## Variables

- `SYMPTOM`: what goes wrong, with the exact error text or trace.
- `REPRO`: steps or input that trigger it (unknown at first is fine).
- `SCOPE`: files, screens, or services suspected (narrow as you go).

## Steps

1. **Reproduce.** Get the failure to happen on demand — a failing
   Vitest test, a dev-server session (`npm run dev` at
   `http://localhost:3000`), or a scan sequence through
   `processBarcode`. For camera bugs off localhost, reproduce over the
   HTTPS LAN setup (`VITE_SSL_CERT`/`VITE_SSL_KEY`) since getUserMedia
   needs a secure context. No repro, no fix.
2. **Isolate.** Narrow `SCOPE` to the smallest unit that still fails:
   bisect inputs, disable layers (mock services in
   `src/services/`), read the `src/tests/` suites to learn the
   intended contract. Suspect backend vs. client early — `/api` goes
   through the dev proxy to `VITE_API_PROXY_TARGET`.
3. **Contract-check.** Compare actual behavior against the intended
   contract: `src/tests/` expectations, tier/rate-limit semantics
   (backend authoritative, local hints), and the documented behavior
   in `SKILLS.md`, `README.md`, and `SETUP.md`. Name the exact
   contract violated.
4. **Fix.** Change only the files the bug needs. No re-architecting,
   renames, or migrations of unrelated wiring as a side effect. Do
   not add React Router, re-enable social login, or weaken PWA/proxy
   behavior.
5. **Verify.** Run the gates from `SKILLS.md` — `npm run lint`,
   `npm run test:run`, and `npm run build` — plus a targeted re-run
   of the reproduction from step 1. Report each command's result; all
   gates must pass before the fix is submitted.
6. **Record.** If the bug reveals a missing rule, test, or decision,
   add it: a regression test in `src/tests/`, a rules bullet, or an
   ADR via the adr-generator prompt.
