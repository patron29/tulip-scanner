# Contributing to Tulip

## Getting started

Read [AGENTS.md](AGENTS.md) first: it is the working guide for this
repo (stack, commands, environment variables, deployment, and the
simulated features you must not touch). Then follow
[docs/SETUP.md](docs/SETUP.md) to get the app running locally.

## Branches and commits

- Current practice is to work on `main` in the local checkout. If a
  change is large or risky, make a short-lived branch off `main`
  named after the work (for example `fix/server-port` or
  `feature/price-history`), and merge it back to `main` when it is
  reviewed.
- Keep commits small and focused: one change per commit, with a
  short imperative summary line (for example `Fix server default
  port to 5001`), plus a sentence in the body when the why is not
  obvious.
- Do not commit generated output (`client/build/`, `node_modules/`),
  `.env` files, or secrets of any kind. `.env` is gitignored; check
  `git status` before committing and leave anything unexpected out.
- Do not push to GitHub without Nicko reviewing the change first.
  As of Dec 5, 2026 there is uncommitted work in the local checkout
  (Dec 2 dependency patches and Dec 5 cleanup); review it before
  adding more on top.

## Checks to run before submitting

Run the checks for every part you touched. All commands are from the
relevant folder unless noted.

Client (`client/`):

```bash
npm run build              # must pass
CI=true npm test           # 16 tests, must all pass
npm run lint               # no new errors; 8 pre-existing errors in test files are known (see AGENTS.md)
```

Server (`server/`):

```bash
npm test                   # Jest suite, 17 tests; NEEDS a running MongoDB, or all 17 fail on connection
npm run test:connection    # env + MongoDB connection check
```

There is no lint script for the server. If you touched
`server/server.js` or `server/config/db.js`, also start the server
(`npm run dev`) and confirm `GET http://localhost:5001/api/health`
returns 200.

If you touched both sides, also run the root commands and smoke-test
the pair: `npm run dev` from the repo root, then sign up, log in,
and look up a seeded barcode in the app at
`http://localhost:3000`.

## What not to change

- The simulated price comparison and coupons
  (`client/src/services/priceService.js`, `Math.random` prices) and
  the paid-upgrade flow (`ManageSubscriptionScreen.js`,
  `UpgradeModal.js`, `PricingPlans.js`, `SubscriptionScreen.js`,
  `client/src/utils/tierConfig.js`). These are placeholders by
  Nicko's decision, not bugs. Do not wire in a payment provider or
  a real price API without his explicit go-ahead, and do not present
  them as real features in docs or UI copy.
- Navigation: the app is state-based (`App.js` / `AppContent.js`).
  Do not reintroduce `react-router-dom` or a router without a
  decision from Nicko.
- `server/config/db.js` fail-fast behaviour (`process.exit(1)` on
  MongoDB failure). It is a known open decision; do not change it
  unprompted.
- Deployment targets: Vercel for the frontend, Render Blueprint
  (`render.yaml`) for the backend. Do not add another deploy path
  (for example gh-pages, which was removed Dec 5, 2026) without
  discussion.
- Do not edit, move, or delete files outside this repo, and do not
  touch the stale standalone checkouts (`tulip-scanner-app`,
  `tulip-backend`); the merged repo is the only live line.

## Reporting problems

If something is broken or a check fails for a reason that is not
your change (for example the server tests failing because MongoDB
is not running), say so plainly in your summary instead of working
around it silently. Known open issues are listed in
[AGENTS.md](AGENTS.md#known-quirks-and-gotchas) and
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#known-limitations-and-open-decisions).
