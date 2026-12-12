# SKILLS.md — tulip-scanner-app skills system index

Tulip — a React PWA product-scanner app: scan barcodes, compare prices across retailers, and find coupons (Vite 6 + React 19 + Tailwind 3). Work stays on branch `revamp/modernize` unless the task says otherwise; there is no known production URL — TODO(owner).
Start here, then read the rules in `.skills/rules/` before editing.
Think of this file as the table of contents: the entry point to
everything an agent needs for this repo.

## What `.skills/` holds

- [`.skills/config.yaml`](.skills/config.yaml) — system config: project and
  version, inventory of rules/agents/prompts paths, pre-submit gates,
  schedules, and protected paths.
- [`.skills/rules/`](.skills/rules) — always-on working rules (see below).
- [`.skills/agents/`](.skills/agents) — task agents:
  - [code-reviewer](.skills/agents/code-reviewer.md) — review gate
  - [test-generator](.skills/agents/test-generator.md) — test author
  - [refactor-specialist](.skills/agents/refactor-specialist.md) — safe refactors
  - [security-auditor](.skills/agents/security-auditor.md) — security checklist audit
- [`.skills/prompts/`](.skills/prompts) — reusable prompts:
  - [adr-generator](.skills/prompts/adr-generator.prompt.md) — draft a new ADR
  - [bug-analysis](.skills/prompts/bug-analysis.prompt.md) — diagnose a bug
  - [tulip-scanner-app](.skills/prompts/skills/tulip-scanner-app.md) — project-level skill playbook

## How rules, agents, and prompts are used

- **Rules** apply to every change: follow
  [coding-standards](.skills/rules/coding-standards.md),
  [testing-guidelines](.skills/rules/testing-guidelines.md), and
  [security-rules](.skills/rules/security-rules.md) before editing, and
  re-check the protected paths in `.skills/config.yaml` before submitting.
- **Agents** are picked per task: an auth/scan-pipeline change gets
  code-reviewer plus security-auditor; new behavior gets test-generator;
  cleanup gets refactor-specialist. Open the agent file, follow its
  checklist, and report in its output format.
- **Prompts** are copy-in starters for recurring jobs: fill the variables
  at the top of the prompt file, then run its steps in order.

## Exact commands

From `package.json` scripts + `README.md` (verified in the manifest, not run here):

```bash
npm ci                 # install dependencies (CI uses this)
npm run dev            # dev server at http://localhost:3000 (also npm start)
npm test               # Vitest watch mode
npm run test:run       # Vitest run once (CI uses this; README says 84 tests)
npm run test:coverage  # Vitest with coverage
npm run lint           # ESLint (0 errors expected; warnings advisory)
npm run lint:fix       # ESLint with --fix
npm run build          # production build into build/
npm run preview        # serve the production build locally
```

Phone testing (same Wi-Fi): the dev server binds all interfaces, so open
the printed `Network:` URL on the phone; for camera use, set
`VITE_SSL_CERT` / `VITE_SSL_KEY` in `.env` (see `.cert/`) and open
`https://<lan-ip>:3000` — getUserMedia needs a secure context.

Before submitting any change, run `npm run lint`, `npm run test:run`,
and `npm run build` — all three must pass (mirrors CI).

## Links

Rules:

- [coding-standards](.skills/rules/coding-standards.md)
- [testing-guidelines](.skills/rules/testing-guidelines.md)
- [security-rules](.skills/rules/security-rules.md)

Agents and prompts:

- [code-reviewer](.skills/agents/code-reviewer.md)
- [test-generator](.skills/agents/test-generator.md)
- [refactor-specialist](.skills/agents/refactor-specialist.md)
- [security-auditor](.skills/agents/security-auditor.md)
- [adr-generator](.skills/prompts/adr-generator.prompt.md)
- [bug-analysis](.skills/prompts/bug-analysis.prompt.md)
- [tulip-scanner-app project skill](.skills/prompts/skills/tulip-scanner-app.md)

Repo docs (all that exist — there is no CONTRIBUTING.md or docs/):

- [SKILLS.md](SKILLS.md) — this index, read first
- [README.md](README.md) — project overview, env table, deploy contract
- [SETUP.md](SETUP.md) — setup notes
- [CHANGELOG.md](CHANGELOG.md) — release history
- [LICENSE](LICENSE) — MIT
