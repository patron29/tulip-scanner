# Coding standards — Tulip Scanner

Always-on rules for every change. Fill each section with the repo's real
convention and a file pointer; delete examples that do not apply.

## Language and strictness

- Language, version, and strictness settings (file: `.env.example`).
  Keep new code strictly typed; do not weaken compiler options.
- Lint gate: `npm run lint` (config: `eslint.config.js`). Errors must be
  zero; warnings must not grow.
- Change only the files the task needs. No re-architecting, renames, or
  migrations as a side effect.

## Imports and module layout

- Import alias / package layout and where new modules go
  (example: `@/` maps to `src/`; routes in `src/app/`, services in
  `src/lib/`, components in `src/components/`).
- Client/server (or public/internal) boundaries: what must stay
  server-side, and the established pattern that enforces it.

## Domain conventions

Declare each convention the codebase follows, with file evidence:

- **Money:** e.g. integer cents past the catalog boundary; formatting is
  display-only; never float-dollar arithmetic.
- **Dates/times:** e.g. half-open `[start, end)` ranges, exclusive end;
  timezone rule for storage vs. display.
- **API error shape:** e.g. JSON `{ error: string }` with the fitting
  status; never leak raw store errors to clients.
- **Logging:** e.g. server code logs details with a `[scope]` prefix and
  returns generic messages; no `console.*` in client code; never log
  secrets, tokens, or full PII.

## Third-party usage limits

- Which SDKs may run where (example: payments SDK server-side only; no
  browser payment SDK without a reason).
- Asset/remote-source allowlists and where they are configured.
