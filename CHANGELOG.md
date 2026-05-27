# Changelog

## [2.0.0] - 2026-05-27

### Changed
- **Migrated build tooling from Create React App (react-scripts) to Vite 6.**
  Eliminated the deprecated CRA/webpack toolchain; `npm audit` went from 50
  vulnerabilities (25 high) to 0.
- **Tailwind CSS is now compiled at build time** (PostCSS) instead of injected
  from a runtime CDN script. Removed an unpinned third-party `<script>`/`<link>`.
- Migrated the test runner from CRA/Jest to **Vitest 4** (jsdom).
- Renamed JSX-containing source files from `.js` to `.jsx`.
- Replaced the CRA `setupProxy.js` with Vite's `server.proxy`; added an optional
  HTTPS dev server (`VITE_SSL_CERT`/`VITE_SSL_KEY`) and LAN host binding.
- Env access moved from `process.env.REACT_APP_*` to `import.meta.env.VITE_*`.

### Security
- Stopped logging JWT tokens and user PII in the auth flows.
- Added URL protocol validation (`safeUrl`) for external retailer links and
  product image URLs; sanitized backend-supplied ingredient text.
- Disabled the fake social login that forged identities to the real auth API.

### Removed
- Dead files: `reportWebVitals`, `AuthContext.js.bak`, `test.ts`, committed
  `build/` output, and stale internal audit docs.

## [Unreleased] - 2025-12-04

### Added
- Environment configuration system with `.env` files
- Centralized configuration utility (`src/utils/config.js`)
- Logging utility with environment-aware logging (`src/utils/logger.js`)
- Input sanitization utilities (`src/utils/sanitize.js`)
- Network timeout handling (30 seconds)
- Offline detection and proper error messages
- Scanner state tracking (`SCANNING`, `PAUSED`, `STOPPED`, `NOT_INITIALIZED`)
- Comprehensive security documentation (`SECURITY_FIXES.md`)

### Changed
- **BREAKING:** API URLs now read from environment variables
- Scanner callbacks now use stable refs to prevent memory leaks
- User data validation no longer mutates original objects
- All `console.log` replaced with centralized logger
- Scanner configuration extracted to constants
- Error boundary now uses centralized logger
- Scanner pause/resume now checks initialization state
- Cleanup functions now properly await async operations

### Fixed
- API URL mismatch between authService and scanService
- Memory leak in ScannerScreen component
- Race condition in scanner cleanup
- Scanner pause/resume bug when not initialized
- Direct mutation of user data objects
- Missing network error handling
- Missing request timeouts
- Unsafe console.log usage in production

### Security
- Added input sanitization for all user inputs
- Enhanced password validation (already existed, now enforced)
- XSS prevention through HTML entity escaping
- Network error handling prevents information leakage
- Environment variables prevent credential exposure
- `.env` file added to `.gitignore`

## Configuration Required

Before running the app, copy `.env.example` to `.env` and update with your API URL:

```bash
cp .env.example .env
```

Edit `.env`:
```
REACT_APP_API_URL=http://your-api-url:5001/api
REACT_APP_ENV=development
```

For production:
```
REACT_APP_API_URL=https://your-api-url.com/api
REACT_APP_ENV=production
```
