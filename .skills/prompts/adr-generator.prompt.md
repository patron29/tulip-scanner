# ADR generator prompt — tulip-scanner-app

Draft a new Architecture Decision Record from a proposal. Fill the
variables, then run the steps in order.

## Variables

- `PROPOSAL`: the decision to record, in one paragraph.
- `STATUS`: `Proposed` (flip to `Accepted` when agreed).
- `DATE`: today's date, YYYY-MM-DD.
- `NUMBER`: next free ADR number (see step 2).

## Steps

1. Read `README.md`, `SETUP.md`, `CHANGELOG.md`, `SKILLS.md`,
   `src/components/AppContent.jsx`, and
   `src/contexts/AuthContext.jsx` before drafting. This repo has no
   `docs/adr/` yet — the first ADR also creates `docs/adr/README.md`
   (index) and `docs/adr/template.md` (with exactly the sections in
   step 3). Every command, path, env name, number, and schedule in the
   ADR must come from those files or from source you open — never
   invent; mark anything uncertain as TODO(owner).
2. Pick the next free ADR number: highest `NNNN` in the `docs/adr/`
   index plus one, zero-padded to 4 digits (`0001` for the first ADR).
3. Draft the ADR with exactly these sections:
   `Status / Date / Context / Decision / Consequences / Alternatives
   considered`. Status starts as `STATUS`.
4. In Context, describe the forces using real evidence: cite the
   components, services, env vars, proxy/PWA settings, and backend
   contracts involved.
5. In Decision, state the concrete mechanism: which files, routes,
   env vars, `vite.config.js` settings, or host configs change. For
   superseding ADRs, name the superseded ADR number explicitly.
6. In Consequences, include operational follow-through: setup steps,
   migration notes for `localStorage` state, test updates, and doc
   updates the decision requires.
7. In Alternatives, record at least one rejected option with the reason
   it lost. Do not propose architectures the repo has rejected (check
   existing ADRs first — e.g. React Router was deliberately not adopted).
8. Add the ADR row to the index in `docs/adr/README.md` and report the
   new file path.
