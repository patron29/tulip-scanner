# Where this project came from

Tulip used to be spread over three repositories. Their full commit history is
part of this one.

| Old repository | Where its files are now |
| --- | --- |
| `tulip-backend` | `server/` (its history was rewritten to use that folder) |
| `tulip-scanner-app`, branch `revamp/modernize` | the project root: `src/`, `public/`, ... |
| `tulip-scanner-app`, branch `main` | history only: an older `client/` + `server/` version |

The copied commits have new ids but the same messages, dates and contents, with
three differences: a local `.env.backup` file is left out, folder paths from a
personal computer are shortened, and the author address is GitHub's no-reply
one.

Useful commands:

```bash
git log --follow -- server/models/User.js
git log --full-history -- client/src/App.js   # files that only exist in the past
git show <commit>:client/src/services/barcodeScanner.js
```

If `git blame` stops at "Join tulip scanner frontend and backend into one
project", run this once in your clone. It changes only your copy and tells git
that the join commit and its history-complete twin are the same:

```bash
git replace 5b30f6a "$(git log --all --format=%H --grep='^Join the histories of tulip-scanner-app and tulip-backend')"
```

## Changed names

| Before | Now |
| --- | --- |
| `npm run dev` in tulip-backend | `npm run dev:api` |
| `npm test` in tulip-backend | `npm run test:api` (no MongoDB needed) |
| `npm run setup`, `npm run test:connection` | `npm run setup:check`, `npm run db:check` |
| `setup.sh`, `setup.bat` | `npm run setup:env` |
| `REACT_APP_API_URL` | `VITE_API_URL` (normally not needed) |
| API on port 5000 | port 5001, because macOS uses 5000 itself |
| `.env` in the backend folder | one `.env` in the project root |

## Left behind on purpose

- `setup.sh`, `setup.bat`, `start-dev.sh`, `test-api.sh`: replaced by the npm
  scripts above.
- `SETUP_GUIDE.md`, `START_HERE.md`, `AUTOMATION_OVERVIEW.md`: described those
  scripts. The useful parts are in `SETUP.md`, `docs/API.md` and
  `docs/DEPLOY.md`.
- `render.yaml`: the API runs on Vercel next to the web app.
- The `client/` app (Create React App) with its own barcode reader: `src/` is
  its newer version, and the `html5-qrcode` package it uses brings its own decoder for
  browsers such as Safari that have none built in.
- Capacitor: it was installed there but never used.
- Express 5 and Mongoose 9: major upgrades, best done on their own.
