# System overview

How the parts of Tulip Scanner fit together. Every route is in
[API.md](../API.md), deploying is in [DEPLOY.md](../DEPLOY.md), and the reasons
are in the [decision records](../adr/README.md).

## Parts

| Part | Lives in | Does |
|------|----------|------|
| Web app | `src/`, `public/` | React 19 app, installable on a phone: camera, screens, offline shell |
| API | `server/` | Express: accounts, product lookup, scan counts, saved products |
| Vercel entry | `api/index.js` | Loads `server/server.js` as one function |
| Database | `server/models/` | MongoDB: `User`, `Product`, `Scan`, `RateLimit` |

One Vercel project serves both halves from one address, so the web app calls
`/api` without a setting. Locally, Vite passes `/api` on to port 5001.

Outside services: Open Food Facts (product details), the FDA, NIH and USDA label
databases (ingredients it does not have, `src/services/officialLabels.js`), Google and Apple (sign-in,
once their client ids are set). The shop links only open a search page.

## A scan

1. The camera, the typed barcode or the demo button calls `processBarcode` in
   `src/components/AppContent.jsx`, which checks the barcode.
2. `GET /api/products/scan/:barcode` checks the token and the month's limit.
3. The product comes from MongoDB, or from Open Food Facts and is then stored.
4. The scan is counted, and the answer carries the new count, which the web app
   takes over.

A product that is not found does not use up a scan.

## What is stored where

- **MongoDB**: accounts, products, scans, plan and scan count, and sign-in
  counters, which MongoDB deletes by itself.
- **The browser** (`localStorage`): the token, the user, settings and saved
  products. The web app keeps saved products here; the API has its own list
  (`/products/saved`) that the web app does not use.

## Good to know

- The function must not exit when the database is away: `server/config/db.js`
  stops the process only outside Vercel.
- Prices, price history and coupons are sample data and are labelled so. There
  is no price source and no payment provider.
- Nothing runs on a schedule. A new month's scan count starts at the next
  request.
