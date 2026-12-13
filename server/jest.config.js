/** Backend (server/) Jest config — kept separate from the Vite frontend. */
module.exports = {
  rootDir: "..",
  testEnvironment: "node",
  testMatch: ["<rootDir>/server/**/*.test.js"],
};
