# Coding standards

Style, naming and the habits that keep this codebase easy to change. The
first section holds for any language. The last section is where this
project records its own conventions.

## Style and naming

- **CS-01** — The formatter and linter configuration in the repository is
  the authority on style. Run them; do not argue with them, and do not
  hand-format against them.
- **CS-02** — Match the file you are in: its naming, its layout, its error
  handling, its test style. Consistency with neighbours beats personal
  preference.
- **CS-03** — Name things for what they mean in the problem, not for their
  type or their history. Spell words out. Use the unit in the name when a
  number has one (`timeoutMs`, `price_cents`).
- **CS-04** — Never weaken a compiler, type-checker or linter setting. A
  suppression is a last resort, covers one line, and carries a comment
  saying why it is safe.

## Structure

- **CS-05** — A function does one thing. Keep decisions (pure code) apart
  from actions (network, disk, clock, database) so the decisions can be
  tested without the actions.
- **CS-06** — Check data where it enters the system: requests, files,
  environment, third-party responses. Check its type, its size and its
  range. Past that boundary, trust the types.
- **CS-07** — Handle an error where something useful can be done about it.
  Never swallow one. An empty `catch` or a bare `except` needs a comment
  that says why ignoring it is correct.
- **CS-08** — Anything that can be retried or delivered twice must be safe
  to run twice. A check followed by a write on shared state needs a guard:
  a unique constraint, a transaction or a conditional update.
- **CS-09** — Set a timeout on every call that leaves the process.
- **CS-10** — Configuration comes from the environment or a config file,
  never from constants scattered through the code. No value that differs
  between environments is hard-coded.

## Values that are easy to get wrong

- **CS-11** — Money that is charged or stored is an integer count of the
  smallest unit (cents), with its currency. Never floating point. Formatting
  happens at display time only.
- **CS-12** — Store instants in UTC and convert at the edge. Name the time
  zone whenever a calendar date depends on one. Ranges are half-open: start
  included, end excluded.
- **CS-13** — Build SQL, shell commands, HTML and file paths with the
  library's safe interface (parameters, argument lists, escaping, path
  joins), never by gluing strings together (see SEC-04).

## Hygiene

- **CS-14** — No dead code, commented-out code, debug output or stray
  `TODO` without an owner in a commit.
- **CS-15** — A comment says why, not what. When you change code, fix or
  delete the comments it makes untrue.
- **CS-16** — Add a dependency only when the standard library and existing
  dependencies cannot reasonably do the job. Say why in the commit message.
  Commit the lockfile, or pin exact versions where there is none.
- **CS-17** — Logs carry a scope and an identifier, never a secret and never
  personal data (see SEC-12).
- **CS-18** — Do not change a public interface (an API route, a command, a
  file format, a database column other code reads) without updating every
  caller and recording it in `CHANGELOG.md`.

## This project's conventions

- **CS-19** — Plain JavaScript on Node 22 or newer (`package.json`). Do not
  add TypeScript unasked. The web app is ES modules: `.jsx` for files with
  JSX, `.js` for the rest. `server/` and `api/` are CommonJS.
- **CS-20** — Lint errors are zero; warnings are advisory and do not grow.
- **CS-21** — Layout: screens in `src/components/`, calls to the API in
  `src/services/`, plain helpers in `src/utils/`; on the server `routes/`,
  `models/`, `middleware/` and `utils/`. Imports are relative.
- **CS-22** — Navigation is the small system in `AppContent.jsx`
  (`window.tulipNavigate`). Do not add a router. Every screen change sets
  `document.title` and moves focus; modals use `useFocusTrap`.
- **CS-23** — Camera, typed and demo scans all go through `processBarcode` in
  `AppContent.jsx`. The server's scan count wins over the local one.
- **CS-24** — Only `src/services/barcodeScanner.js` touches `html5-qrcode`, so
  the library can be replaced.
- **CS-25** — API answers are `{ success: true, data }` or
  `{ success: false, message }` with the fitting status; `docs/API.md` lists
  every route and changes with it.
- **CS-26** — Plan limits live twice: scans in `server/models/User.js` and
  saved products in `server/routes/products.js`, shown to people from
  `src/utils/tierConfig.js`. Change them together.
- **CS-27** — Prices and coupons in `priceService.js` are made up. Any screen
  that shows them shows `SampleDataNote` until there is a real price source.
- **CS-28** — `public/manifest.json` is the app manifest. The service worker
  never answers for `/api/` (`vite.config.js`).
- **CS-29** — Web app code logs through `src/utils/logger.js` and adds no new
  `alert()`.
