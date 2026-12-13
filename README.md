# Tulip Scanner (joined project)

One project, one deployment: the barcode-scanner web app and its API.

This repo joins the former `tulip-scanner-app` (Vite frontend at the root)
and `tulip-backend` (Express API, now under `server/`). The frontend calls
same-origin `/api` by default; on Vercel, `api/index.js` runs the Express
app as a serverless function while the Vite build is served statically.

## Run it

```bash
npm install
cp .env.example .env        # fill in MONGODB_URI and JWT_SECRET for the API
npm run dev                 # frontend (Vite)
npm run start:api           # API on its own port for local dev
npm run test:run            # frontend test suite
npm run build               # production frontend build (build/)
```

On Vercel, set `MONGODB_URI`, `JWT_SECRET`, and `FRONTEND_URL` (the
deployed origin) in the project env. Without `MONGODB_URI`, `/api/health`
still responds, but auth, scans, and products need the database.

The two source repos remain untouched until this joined project is the
one linked from production bookmarks; retire them only after that.
