# ADR generator prompt — tulip-backend

Draft a new Architecture Decision Record from a proposal. Fill the
variables, then run the steps in order.

## Variables

- `PROPOSAL`: the decision to record, in one paragraph.
- `STATUS`: `Proposed` (flip to `Accepted` when agreed).
- `DATE`: today's date, YYYY-MM-DD.
- `NUMBER`: next free ADR number (see step 2).

## Steps

1. Read `SKILLS.md`, `README.md`, `START_HERE.md`, `SETUP_GUIDE.md`,
   `AUTOMATION_OVERVIEW.md`, `.muse/skills/tulip-backend/SKILL.md`, and
   the involved source (`server.js`, `config/`, `middleware/`, `models/`,
   `routes/`, `tests/`, `scripts/`) before drafting. This repo has no
   `docs/adr/` yet — the first ADR creates `docs/adr/README.md` (index)
   plus `docs/adr/template.md` alongside the new record. Every command,
   path, env name, number, and schedule in the ADR must come from those
   files or from source you open — never invent; mark anything uncertain
   as TODO(owner).
2. Pick the next free ADR number: highest `NNNN` in the `docs/adr/` index
   plus one, zero-padded to 4 digits (`0001` for the first ADR).
3. Draft the ADR with exactly these sections:
   `Status / Date / Context / Decision / Consequences / Alternatives
   considered`. Status starts as `STATUS`.
4. In Context, describe the forces using real evidence: cite the routes,
   models, env vars, and tier/limit rules involved.
5. In Decision, state the concrete mechanism: which files, routes, models,
   env vars, or scripts change. For superseding ADRs, name the superseded
   ADR number explicitly.
6. In Consequences, include operational follow-through: setup steps,
   migration notes, test updates (`tests/api.test.js`), and doc updates
   (`README.md`, `SKILLS.md`) the decision requires.
7. In Alternatives, record at least one rejected option with the reason it
   lost. Do not propose architectures the repo has rejected (check
   existing ADRs first).
8. Add the ADR row to the index in `docs/adr/README.md` and report the
   new file path.
