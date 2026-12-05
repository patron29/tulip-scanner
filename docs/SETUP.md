# Tulip Setup

Short front door to get the app running locally. For server detail
(automated setup script, manual steps, helper scripts) see
[server/SETUP_GUIDE.md](../server/SETUP_GUIDE.md) and
[server/START_HERE.md](../server/START_HERE.md). For how the pieces
fit together see [ARCHITECTURE.md](ARCHITECTURE.md), and for
day-to-day commands see [AGENTS.md](../AGENTS.md).

## Prerequisites

- Node.js 16+ and npm 8+ (verified working Dec 5, 2026 on Node
  v24.22.1 / npm 10.9.4).
- MongoDB running locally (default `mongodb://localhost:27017/tulip`),
  or a MongoDB Atlas cluster URI. Without MongoDB the server exits
  on start (see "Gotchas" below) and the server tests cannot run.
- A terminal, and a browser for the frontend.

## Install

From the repo root:

```bash
npm run install:all   # installs server/ then client/ dependencies
```

Or per part:

```bash
cd server && npm install
cd ../client && npm install
```

## Environment setup

Only variable names are listed here. Never put real values in a doc,
a commit, or chat.

### Server: `server/.env`

Create `server/.env` (gitignored, never committed) with these keys:

- `PORT` — default `5001` when unset; the frontend expects the API
  on 5001, so leave it at `5001` unless you also change the client
  fallback.
- `MONGODB_URI` — for example the local default
  `mongodb://localhost:27017/tulip`.
- `MONGODB_TEST_URI` — test database URI, used by the Jest suite.
- `JWT_SECRET` — secret used to sign JWTs.
- `FRONTEND_URL` — `http://localhost:3000` for local development.
- `NODE_ENV` — `development` locally; `test` skips the DB
  connection and the HTTP listener (used by Jest).

The server setup script can generate this file for you
(`./setup.sh` on Mac/Linux, `setup.bat` on Windows, from
`server/`); see [server/SETUP_GUIDE.md](../server/SETUP_GUIDE.md).
A `server/.env.backup` file exists locally with placeholder values
only.

### Client: `REACT_APP_API_URL`

Optional. The client reads `REACT_APP_API_URL` and falls back to
`http://localhost:5001/api`. For local development you do not need
to set it. For the live Vercel frontend it must be set in the Vercel
dashboard to the live backend URL (there is no live backend yet;
see AGENTS.md).

## First run

From the repo root:

```bash
npm run dev      # server on :5001 and client on :3000
```

Or run them separately:

```bash
npm run dev:server   # API at http://localhost:5001/api
npm run dev:client   # app at http://localhost:3000
```

Seed sample products (Coca-Cola, Doritos, Cheerios, Tide, Charmin):

```bash
npm run seed
```

Then open `http://localhost:3000`, sign up, log in, and look up a
seeded barcode. Verify the API is up first if anything fails:

```bash
curl http://localhost:5001/api/health
```

Expected: HTTP 200 with
`{"success": true, "message": "Tulip API is running", ...}`.

## Tests

Client (`client/`):

```bash
CI=true npm test    # 16 tests, single run, no watch mode
npm run test:coverage
```

Server (`server/`): the Jest suite needs a running MongoDB. Without
one, all 17 tests fail on connection, which tells you nothing about
the code.

```bash
npm test                   # Jest suite
npm run test:connection    # env + MongoDB connection check
```

## Gotchas

- The server exits (`process.exit(1)` in `server/config/db.js`) if
  it cannot connect to MongoDB, about a second after starting. If
  the server starts then disappears, check MongoDB first, then
  `MONGODB_URI` in `server/.env`.
- The frontend talks to the backend directly, not through a proxy.
  If login or product lookup fails locally, check that the server is
  actually running on port 5001 and that `REACT_APP_API_URL` (if
  set) points at it.
- Price comparison, coupons, and the paid upgrade are simulated
  placeholders, not live features. Prices are random, and upgrading
  shows a success alert without taking payment. Do not treat them
  as broken, and do not "fix" them without Nicko's go-ahead. See
  [AGENTS.md](../AGENTS.md#simulated-features-product-decisions-do-not-change).
