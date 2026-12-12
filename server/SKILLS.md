# SKILLS.md — tulip-backend skills system index

Express + Mongoose REST API for Tulip, a barcode-scanning price-comparison app (Node >= 16, Express 4, Mongoose 8, JWT auth). Local dev at http://localhost:5000/api.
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
  - [tulip-backend](.skills/prompts/skills/tulip-backend.md) — project-level skill playbook

## How rules, agents, and prompts are used

- **Rules** apply to every change: follow
  [coding-standards](.skills/rules/coding-standards.md),
  [testing-guidelines](.skills/rules/testing-guidelines.md), and
  [security-rules](.skills/rules/security-rules.md) before editing, and
  re-check the protected paths in `.skills/config.yaml` before submitting.
- **Agents** are picked per task: a tier/scan-limit change gets code-reviewer
  plus security-auditor; new behavior gets test-generator; cleanup gets
  refactor-specialist. Open the agent file, follow its checklist, and
  report in its output format.
- **Prompts** are copy-in starters for recurring jobs: fill the variables
  at the top of the prompt file, then run its steps in order.

## Exact commands

```bash
npm install            # install dependencies
npm run dev            # nodemon server.js — dev server at http://localhost:5000
npm start              # node server.js — production server
npm test               # node test-connection.js — MongoDB/connection tester, NOT jest
npm run setup          # node setup-check.js — verify setup is complete
npm run db:seed        # node scripts/seed-products.js — sample products
npm run db:reset       # node scripts/reset-db.js — WIPES ALL DATA, never run unasked
npx jest               # real test suite: tests/api.test.js (needs local MongoDB)
./setup.sh             # Mac/Linux one-click setup (generates .env + JWT secret)
./start-dev.sh         # quick start wrapper (Mac/Linux)
./test-api.sh          # curl-based endpoint smoke test (Mac/Linux)
```

There is no lint config and no lint gate in this repo; there is no build
step (plain Node). Before submitting any change, run `npm test`
(connection probe), `./test-api.sh` (endpoint smoke), and `npx jest`
(Jest suite) — all three must pass. Never run `npm run db:reset`
unasked: it deletes all data.

Key quirk: `npm test` does NOT run Jest — Jest is only reachable via
`npx jest`. Env names (never values): `PORT`, `NODE_ENV`, `MONGODB_URI`,
`JWT_SECRET`, `FRONTEND_URL`, `MONGODB_TEST_URI` (tests only, set in
`tests/setup.js`).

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
- [tulip-backend project skill](.skills/prompts/skills/tulip-backend.md)

Repo docs:

- [SKILLS.md](SKILLS.md) — this index, read first
- [README.md](README.md) — one-click setup, endpoints, tiers
- [START_HERE.md](START_HERE.md) — quick orientation
- [SETUP_GUIDE.md](SETUP_GUIDE.md) — detailed setup instructions
- [AUTOMATION_OVERVIEW.md](AUTOMATION_OVERVIEW.md) — setup automation details

There is no CONTRIBUTING.md, CHANGELOG.md, AGENTS.md, or docs/ directory
in this repo; there is no live deployment URL (TODO(owner) if one exists).
