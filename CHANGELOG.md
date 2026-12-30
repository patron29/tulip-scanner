# Changelog

## [Unreleased]

### Added
- Ingredients for more products: over-the-counter medicine, sun care and fluoride
  toothpaste from FDA labels, supplements from the NIH, and US packaged food from
  the USDA once `FDC_API_KEY` is set. They are asked when Open Food Facts and its
  sister sites do not know what is in a product, and win for anything but food.
- Anyone can scan or type a barcode without an account. The facts come straight
  from Open Food Facts and its sister sites, which also credit the source.
- Products show allergens, Nutri-Score and nutrition where they are known.
- Without an account, up to 10 products can be saved in the browser.
- Tests for every screen, component, service and API route. CI measures coverage
  over all source files and fails when it drops below the set floors.

### Changed
- On a wide screen the home page uses the full width: the barcode box sits beside
  your saved products or what a scan tells you.
- New look for every screen, with colours taken from the app icon and one
  typeface served by the app itself. Light and dark share one list of colours
  in `src/index.css`.
- A tab bar (Home, Saved, Scan, Plans, Account) replaces the menu behind the
  avatar, and saved products have a screen of their own with a search box.
- Messages and questions appear inside the app instead of in browser pop-ups.
- The app opens without a two-second splash screen.
- Plans no longer show an invented payment card or yearly prices, and paid
  plans say "Not on sale yet", because the API refuses them.
- Settings keep only the switches that do something. Google and Apple sign-in
  show only when they are set up.
- Shop icons are drawn by the app; it no longer asks another site for logos.
- AI coding assistants now share one set of instructions: `SKILLS.md`, with the
  rules in `.skills/` and a check that keeps them consistent. It replaces two
  older copies and the `.muse/` folder.

### Fixed
- Shared links show a picture, and describe the app the way the home screen does: what is in a
  product and where to buy it.
- Care products no longer show a car, and categories no longer show names such as
  "open-beauty-facts".
- Damaged data in the browser no longer stops the app: an unreadable entry in the
  saved products crashed the home screen, and a damaged scan counter blocked every
  scan.
- The camera reads shop barcodes only. A QR code on a package could be taken for
  a product number and show the wrong product.
- With no scans left, the scanner says so and offers to try again, instead of
  showing a camera that has stopped.
- Scans start again in a new month for people who signed in with none left.
- Signing in or up never changes the email address that was typed. An address
  that is not allowed gets a message.
- With an account, beauty, pet and other products are found too, as they
  already were without one.
- When the database is away, the API says so at once and connects again with the
  next request.
- The API stored 0 calories for every product, because it read a field that
  does not exist.
- The barcode can be typed when the camera does not start; the button did
  nothing before.
- The Saved button on a product removes it again, with Undo.
- Signed out, the scan button offers an account instead of being disabled.
- The sample price history no longer changes each time the screen redraws.
- The Tulip logo shows again: the page asked for an image file that does not
  exist.

### Security
- Browsers are told what each page may load, and other sites can no longer show it in a frame.
- `npm audit` reports nothing. The updates are to test and build tools only;
  the app and the API had no open advisories.
- The API looks up barcodes of 8 to 20 digits and nothing else.

## [2.1.0] - 2026-07-08

### Fixed
- **Camera scanning could never start**: the scanner container div was only
  rendered after loading finished, but `Html5Qrcode` is constructed (and throws)
  during loading. The container is now always mounted, with UI overlaid on top.
- **Unmount during camera start** no longer leaves the camera streaming: the
  scanner service tracks in-flight starts and shuts down orphaned streams.
- **Failed scans no longer strand the scanner screen**: scan errors now render
  on the scanner screen with a "Scan Again" retry (previously they were only
  visible on the home screen while the camera silently stopped).
- **Double HTML-escaping corrupted displayed text** ("Ben &amp; Jerry's"):
  product names, brands, ingredients, and user names are now normalized without
  HTML-encoding (React escapes at render time); URLs still go through `safeUrl`.
- **Sign-in no longer enforces the registration password-strength policy**,
  which locked out accounts created under older rules.
- **Saved products** now persist deletions of the last item and are cleared
  from memory on logout (previously the next user could inherit them).
- **Stale price comparisons and coupons** from the previous product are cleared
  when a new product is scanned.
- **Pull-to-refresh** uses native non-passive touch listeners (React registers
  `touchmove` passively, making `preventDefault()` a no-op).
- **Settings** parsing is crash-safe and merges stored values over defaults;
  "Clear Cache & Data" now clears the auth token and saved products too.
- `validateBarcode` no longer throws on non-string input.

### Added
- **PWA service worker** (vite-plugin-pwa, auto-update): offline app shell,
  prompt-free updates after deploys.
- **Chunk-load failure recovery** in ErrorBoundary: one automatic reload after
  a deploy invalidates hashed chunks, then a friendly error screen.
- **CI workflow** (GitHub Actions): lint + tests + build; `engines` field and
  `.nvmrc` pin the Node version.
- **Accessibility pass**: dialog semantics + focus traps + Escape handling on
  all modals; labeled form fields with linked, announced errors; `role=switch`
  toggles; keyboard-accessible product rows and coupon cards; aria-labels on
  icon-only buttons; live regions for scanner/loading/error states; document
  title + focus management on navigation; `prefers-reduced-motion` respected;
  AA-contrast CTA gradients and error text.
- **73 new tests** (84 total): validation, sanitization, settings persistence,
  price/coupon math, text utils, product service (mocked fetch), scanner
  lifecycle races, ScannerScreen regression tests, ErrorBoundary.
- `LICENSE` file (MIT), Open Graph/Twitter meta tags.

### Changed
- **ESLint 9 flat config** (`eslint.config.js`), replacing EOL ESLint 8.
- **Production builds no longer ship source maps** (`VITE_SOURCEMAP=true` to
  re-enable) and icons are properly sized (4.4 MB of duplicate 1024×1024 PNGs
  replaced by real 32/180/192/512 px versions — ~60% smaller deploys).
- `.env`/`.env.example` migrated from CRA-era `REACT_APP_*`/`SSL_CRT_FILE`
  names (which Vite ignored) to working `VITE_*` equivalents.
- Main app chunks are prefetched during the splash screen.

### Removed
- Dead code: `AppRouter.jsx` (unused react-router copy), `RouterContext.jsx`,
  `navigationService.js`, `DarkModeStyles.jsx` (519-line stale fork),
  `TestNavigationButton.jsx`, empty `PricingPlans.js`, `logo.svg`, CRA-era
  `public/index.html` (with its Tailwind CDN script), CRA logo PNGs, unused
  helper exports, and the CRA `browserslist` block.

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

### Earlier work, noted on 2025-12-04

#### Added
- Environment configuration system with `.env` files
- Centralized configuration utility (`src/utils/config.js`)
- Logging utility with environment-aware logging (`src/utils/logger.js`)
- Input sanitization utilities (`src/utils/sanitize.js`)
- Network timeout handling (30 seconds)
- Offline detection and proper error messages
- Scanner state tracking (`SCANNING`, `PAUSED`, `STOPPED`, `NOT_INITIALIZED`)
- Comprehensive security documentation (`SECURITY_FIXES.md`)

#### Changed
- **BREAKING:** API URLs now read from environment variables
- Scanner callbacks now use stable refs to prevent memory leaks
- User data validation no longer mutates original objects
- All `console.log` replaced with centralized logger
- Scanner configuration extracted to constants
- Error boundary now uses centralized logger
- Scanner pause/resume now checks initialization state
- Cleanup functions now properly await async operations

#### Fixed
- API URL mismatch between authService and scanService
- Memory leak in ScannerScreen component
- Race condition in scanner cleanup
- Scanner pause/resume bug when not initialized
- Direct mutation of user data objects
- Missing network error handling
- Missing request timeouts
- Unsafe console.log usage in production

#### Security
- Added input sanitization for all user inputs
- Enhanced password validation (already existed, now enforced)
- XSS prevention through HTML entity escaping
- Network error handling prevents information leakage
- Environment variables prevent credential exposure
- `.env` file added to `.gitignore`
