# Bug analysis prompt — Tulip Scanner

Diagnose a failure from a report, stack trace, or logs. Fill the
variables, then run the steps in order.

## Variables

- `describe the symptom`: what goes wrong, with the exact error text or trace.
- `steps to reproduce`: steps or input that trigger it (unknown at first is fine).
- `affected area`: files, routes, or jobs suspected (narrow as you go).

## Steps

1. **Reproduce.** Get the failure to happen on demand — a failing test,
   a request sequence, or a scheduled-job trigger. No repro, no fix.
2. **Isolate.** Narrow `affected area` to the smallest unit that still fails:
   bisect inputs, disable layers, read the co-located tests to learn the
   intended contract.
3. **Contract-check.** Compare actual behavior against the intended
   contract: co-located test expectations, store constraints, and the
   documented behavior in `docs/architecture/`, `SKILLS.md`, and
   `docs/guides/`. Name the exact contract violated.
4. **Fix.** Change only the files the bug needs. No re-architecting,
   renames, or migrations of unrelated wiring as a side effect.
5. **Verify.** Run the gates from `SKILLS.md` — `npm run test:run`,
   `npm run build`, and `npm run lint` — plus a targeted re-run of the
   reproduction from step 1. Report each command's result; all gates
   must pass before the fix is submitted.
6. **Record.** If the bug reveals a missing rule, test, or decision,
   add it: a regression test, a rules bullet, or an ADR via the
   adr-generator prompt.
