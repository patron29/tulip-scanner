# ADR generator prompt — Tulip Scanner

Draft a new Architecture Decision Record from a proposal. Fill the
variables, then run the steps in order.

## Variables

- `Record decision here`: the decision to record, in one paragraph.
- `Proposed`: `Proposed` (flip to `Accepted` when agreed).
- `2026-12-12`: today's date, YYYY-MM-DD.
- `0001`: next free ADR number (see step 2).

## Steps

1. Read `docs/adr/README.md`, `docs/adr/template.md`,
   `docs/architecture/`, `SKILLS.md`, and `docs/guides/` before drafting.
   Every command, path, env name, number, and schedule in the ADR must come
   from those files or from source you open — never invent; mark anything
   uncertain as TODO(owner).
2. Pick the next free ADR number: highest `NNNN` in the `docs/adr/` index
   plus one, zero-padded to 4 digits.
3. Draft the ADR with exactly the template's sections:
   `Status / Date / Context / Decision / Consequences / Alternatives
   considered`. Status starts as `Proposed`.
4. In Context, describe the forces using real evidence: cite the routes,
   modules, tables, env vars, and schedules involved.
5. In Decision, state the concrete mechanism: which files, routes, tables,
   env vars, or services change. For superseding ADRs, name the superseded
   ADR number explicitly.
6. In Consequences, include operational follow-through: setup steps,
   migration notes, test updates, and doc updates the decision requires.
7. In Alternatives, record at least one rejected option with the reason it
   lost. Do not propose architectures the repo has rejected (check
   existing ADRs first).
8. Add the ADR row to the index in `docs/adr/README.md` and report the
   new file path.
