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
| `PUT /auth/upgrade` 🔒 | Change plan: `{ tier: "basic" or "premium" }` |
| `PUT /auth/downgrade` 🔒 | Back to the free plan |
| `GET /products/scan/:barcode` 🔒 | Look up a product and count one scan |
| `GET /products/:barcode` 🔒 | Look up a product already in the database |
| `GET /products/search?q=` 🔒 | Search by name or brand |
| `GET /products/saved` 🔒 | Saved products |
| `POST /products/save/:productId`, `DELETE /products/save/:productId` 🔒 | Save or remove a product |
| `POST /scans` 🔒 | Record a scan |
| `GET /scans/history` 🔒 | The last 50 scans |
| `GET /scans/:id`, `DELETE /scans/:id` 🔒 | One scan |

Scans per month: free 5, basic 100, premium unlimited. Products that are not in
the database are looked up at Open Food Facts and then stored.

`npm run db:seed` adds these sample barcodes: `012000161551`, `028400064057`,
`016000119949`, `011110856364`, `070470002255`.
