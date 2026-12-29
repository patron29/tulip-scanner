# API

Base address: `/api` (locally `http://localhost:5001/api`). Routes marked with
a lock need the header `Authorization: Bearer <token>`.

| Route | What it does |
| --- | --- |
| `GET /health` | Is the API up, and is the database connected |
| `POST /auth/signup` | New account: `{ email, password, name }` |
| `POST /auth/login` | Sign in: `{ email, password }` |
| `POST /auth/google`, `POST /auth/apple` | Sign in with the provider's `{ idToken }` |
| `GET /auth/me` 🔒 | The signed-in user |
| `PUT /auth/upgrade` 🔒 | Paid plan: `{ tier: "basic" or "premium" }`. Answers 402 until payments exist; `DEMO_UPGRADES=true` opens it for local demos |
| `PUT /auth/downgrade` 🔒 | Back to the free plan |
| `GET /products/scan/:barcode` 🔒 | Look up a product and count one scan. The barcode has 8 to 20 digits (otherwise 400) |
| `GET /products/:barcode` 🔒 | Look up a product already in the database |
| `GET /products/prices/:barcode` 🔒 | Links that search shops for the product. `onlinePrices` stays empty until there is a price source |
| `GET /products/search?q=` 🔒 | Search by name or brand |
| `GET /products/saved` 🔒 | Saved products |
| `POST /products/save/:productId`, `DELETE /products/save/:productId` 🔒 | Save or remove a product |
| `POST /scans` 🔒 | Record a scan |
| `GET /scans/history` 🔒 | The last 50 scans |
| `GET /scans/:id`, `DELETE /scans/:id` 🔒 | One scan |

Answers look like `{ success: true, data }`, or `{ success: false, message }` when
something went wrong. Too many sign-in attempts get a 429: 10 for one account
from one address, or 100 in total from one address, per 15 minutes. An email
that already has a password cannot be joined to a Google or Apple sign-in (409).
Every route except `/health` and `/foods` gets a 503 when the database is missing or away.

Scans per month: free 5, basic 100, premium unlimited. Products that are not in
the database are looked up at Open Food Facts and its sister sites, and then
stored.

`GET /foods/:barcode` needs no account and no database. It asks the USDA with
`FDC_API_KEY`, 20 times a minute at most for one address, and answers 404 when
the key is not set.

`npm run db:seed` adds these sample barcodes: `012000161551`, `028400064057`,
`016000119949`, `011110856364`, `070470002255`.
