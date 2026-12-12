# 🌷 Tulip - Smart Product Scanner App

A React-based product scanner PWA: scan barcodes with the camera, compare prices across retailers, and find coupons.

![Version](https://img.shields.io/badge/version-2.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![React](https://img.shields.io/badge/react-19-61dafb.svg)

## 🚀 Features

- 📷 **Camera barcode scanning** (html5-qrcode; UPC/EAN/QR and more)
- ⌨️ **Manual barcode entry** with validation
- 💰 **Price comparison** across retailers
- 🎟️ **Coupon discovery** and application
- 💾 **Saved products** (persisted locally)
- 🌙 **Dark mode**, pull-to-refresh, installable PWA with offline app shell
- 🔐 **Tiered accounts** (free / basic / premium) backed by a JWT API

## 🛠️ Tech Stack

- **Build tool**: Vite 6 + vite-plugin-pwa (service worker, auto-update)
- **Frontend**: React 19
- **Styling**: Tailwind CSS 3, compiled at build time (PostCSS)
- **Icons**: Lucide React
- **Auth**: JWT against the Tulip backend (`/api` proxy in dev)
- **Testing**: Vitest 4 + React Testing Library (85 tests)
- **Linting**: ESLint 9 (flat config) + react + react-hooks

## 📋 Prerequisites

- Node.js 20+ (`.nvmrc` pins 24)
- npm 9+

## 🔧 Installation

```bash
npm ci                 # install dependencies
cp .env.example .env   # optional; defaults work out of the box
npm run dev            # start the dev server at http://localhost:3000
```

API requests to `/api` are proxied to the backend (default
`https://localhost:5001`); override with `VITE_API_PROXY_TARGET` in `.env`.

### Environment variables

All app-visible env vars use Vite's `VITE_` prefix (see `.env.example`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | API base URL the app calls at runtime |
| `VITE_API_PROXY_TARGET` | `https://localhost:5001` | Dev-proxy target for `/api` |
| `VITE_SSL_CERT` / `VITE_SSL_KEY` | unset | Enable HTTPS dev server (phone camera testing) |
| `VITE_SOURCEMAP` | unset | `true` emits production source maps (off by default) |

For production builds, set `VITE_API_URL` to the real API origin.

## 📁 Project Structure

Components and other JSX files use `.jsx`; plain-JS modules (services, utils)
stay `.js`. `index.html` lives at the project root (Vite convention).

```
tulip-scanner-app/
├── index.html               # Vite entry HTML
├── vite.config.js           # dev server/proxy, build, PWA, vitest config
├── eslint.config.js         # ESLint 9 flat config
├── public/                  # static assets (manifest, icons, robots.txt)
├── .github/workflows/ci.yml # CI: lint + test + build
└── src/
    ├── components/          # screens and UI components (.jsx)
    ├── contexts/            # AuthContext
    ├── hooks/               # useFocusTrap
    ├── services/            # API clients, barcode scanner wrapper (.js)
    ├── utils/               # validation, sanitize, settings, logger, config
    └── tests/               # Vitest + RTL test suites
```

Navigation is intentionally a lightweight custom system (`window.tulipNavigate`
globals owned by `AppContent`), not React Router.

## 🧪 Testing & Linting

```bash
npm test               # watch mode
npm run test:run       # run once (CI)
npm run test:coverage  # with coverage
npm run lint           # ESLint (0 errors expected; warnings are advisory)
```

CI (GitHub Actions) runs lint, tests, and the production build on every push.

## 📱 Testing on a phone (same Wi-Fi)

The dev server binds to all interfaces (`host: true`), so it prints a
`Network:` URL like `http://192.168.x.x:3000` — open that on your phone.

Camera scanning requires a **secure context** (HTTPS) off localhost. Point
`VITE_SSL_CERT` / `VITE_SSL_KEY` in `.env` at a locally-trusted cert (see
`.cert/`), restart, and open `https://<your-lan-ip>:3000`.

## 🚀 Deployment

```bash
npm run build     # outputs to build/
npm run preview   # serve the production build locally
```

The build is a static SPA + service worker; host it on any static host. Two
things the host must provide:

1. **SPA fallback**: rewrite unknown paths to `/index.html`.
2. **Security headers** (recommended):
   - `Content-Security-Policy` — e.g.
     `default-src 'self'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'; connect-src 'self' <api-origin>; frame-ancestors 'none'`
     (adjust `connect-src` to your API origin; `style-src 'unsafe-inline'` is
     required by injected component styles)
   - `Strict-Transport-Security: max-age=31536000; includeSubDomains`
   - `X-Content-Type-Options: nosniff`
   - `Referrer-Policy: strict-origin-when-cross-origin`

Production builds do not ship source maps (set `VITE_SOURCEMAP=true` to debug).

## ⚠️ Known limitations (require backend work)

- **JWT is stored in `localStorage`**, which is readable by any XSS. Moving to an
  httpOnly, Secure, SameSite cookie set by the backend is recommended.
- **Scan rate limiting is client-side only** (`localStorage`) and therefore
  bypassable; it should be enforced on the backend.
- **Social login (Google/Apple) is disabled** pending a real OAuth flow.
- **Password reset is not implemented on the backend**; the UI points users to
  support.
- **html5-qrcode is unmaintained** (last release 2023). It works today; a
  future migration to the native `BarcodeDetector` API with a maintained
  ponyfill (e.g. `barcode-detector`) is the planned path.

## 📄 License

MIT — see [LICENSE](LICENSE).

## 📞 Support

For support, email support@tulipapp.com or open an issue in the repository.
