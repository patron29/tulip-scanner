/** Backend (server/) Jest config — kept separate from the Vite frontend. */
// `npm run test:api` starts Jest with --experimental-vm-modules: the MongoDB
// driver loads a Node module with import(), which Jest blocks otherwise, and
// every connection then times out.
module.exports = {
  rootDir: "..",
  testEnvironment: "node",
  testMatch: ["<rootDir>/server/**/*.test.js"],
  // Starts a throwaway in-memory MongoDB, so no database has to be installed
  // or running and no real one can be touched.
  globalSetup: "<rootDir>/server/tests/startDatabase.js",
  globalTeardown: "<rootDir>/server/tests/stopDatabase.js",
  setupFilesAfterEnv: ["<rootDir>/server/tests/setup.js"],
  // Every source file counts, also one that no test imports.
  collectCoverageFrom: ["server/**/*.js", "api/**/*.js", "!server/**/*.test.js", "!server/tests/**", "!server/jest.config.js"],
  // Just below what the tests reach, so coverage cannot slip unseen.
  coverageThreshold: { global: { statements: 98, branches: 95, functions: 97, lines: 98 } },
  coverageDirectory: "<rootDir>/coverage/server",
};
