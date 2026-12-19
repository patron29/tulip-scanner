# Tulip Scanner

Barcode scanner web app and its API, in one project and one deployment. Live at
<https://tulip-scanner.vercel.app>.

| Folder | What it is |
| --- | --- |
| `src/`, `public/`, `index.html` | the web app (Vite + React) |
| `server/` | the API (Express + MongoDB) |
| `api/` | the small entry file that runs `server/` on Vercel |

## Run it on your computer

You need Node 22 or newer, and MongoDB (local, or a free Atlas cluster).

```bash
npm install
npm run setup:env      # creates .env with a new JWT_SECRET
npm run setup:check    # says what is still missing
npm run db:seed        # optional: five sample products
```

Then use two terminals:

```bash
npm run dev:api        # the API, http://localhost:5001/api
npm run dev            # the web app, http://localhost:3000
```

The web app sends `/api` calls to port 5001 by itself.

## Check a change

```bash
npm run lint
npm run test:run       # web app tests
npm run test:api       # API tests, with a throwaway in-memory database
npm run build
```

The first `test:api` downloads a small MongoDB copy, so it takes a moment.

## More

- [SKILLS.md](SKILLS.md): start here if you are an AI coding assistant
- [CONTRIBUTING.md](CONTRIBUTING.md): how to propose a change
- [SETUP.md](SETUP.md): settings, phone testing, common problems
- [docs/DEPLOY.md](docs/DEPLOY.md): putting it live on Vercel
- [docs/API.md](docs/API.md): all API routes
- [docs/HISTORY.md](docs/HISTORY.md): how the old repositories were joined, and
  what moved where
