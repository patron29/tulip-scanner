# SKILLS.md — Tulip Scanner skills system index

Barcode scanner web app with its API in one deployment. (Vite + React frontend; Express API under server/ run as Vercel functions via api/; MongoDB via Mongoose; Vitest.). Live at https://tulip-scanner-joined.vercel.app.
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
  - [tulip-scanner](.skills/prompts/skills/tulip-scanner.md) — project-level skill playbook

## How rules, agents, and prompts are used

- **Rules** apply to every change: follow
  [coding-standards](.skills/rules/coding-standards.md),
  [testing-guidelines](.skills/rules/testing-guidelines.md), and
  [security-rules](.skills/rules/security-rules.md) before editing, and
  re-check the protected paths in `.skills/config.yaml` before submitting.
- **Agents** are picked per task: a money-path change gets code-reviewer
  plus security-auditor; new behavior gets test-generator; cleanup gets
  refactor-specialist. Open the agent file, follow its checklist, and
  report in its output format.
- **Prompts** are copy-in starters for recurring jobs: fill the variables
  at the top of the prompt file, then run its steps in order.

## Exact commands

```bash
npm install     # install dependencies
npm run setup:env   # create .env with a new JWT_SECRET
npm run dev         # web app at http://localhost:3000
npm run dev:api     # API at http://localhost:5001/api, restarts on changes
npm run build       # production build of the web app
npm run start:api   # API without restarts
npm run test:run    # web app tests (Vitest)
npm run test:api    # API tests (Jest, in-memory MongoDB)
npx vitest  # watch mode
npm run test:coverage    # coverage report
npm run lint        # lint — errors fail, warnings do not
```

Before submitting any change, run `npm run test:run`, `npm run test:api`,
`npm run build`, and `npm run lint` — all four must pass.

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
- [tulip-scanner project skill](.skills/prompts/skills/tulip-scanner.md)

Repo docs:

- [SKILLS.md](SKILLS.md) — this index, read first
- [CONTRIBUTING.md](CONTRIBUTING.md) — branch/commit rules, pre-submit list
- [README.md](README.md) — project overview
- [CHANGELOG.md](CHANGELOG.md) — release history
- [docs/adr/](docs/adr) — architecture decision records
- [docs/architecture/](docs/architecture) — system overview, data flow, diagrams
- [docs/guides/](docs/guides) — getting started, local development
- [docs/runbooks/](docs/runbooks) — deployment, incident response
