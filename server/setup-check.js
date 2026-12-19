// Check that this computer is ready to run Tulip.
// Run from the project root with: npm run setup:check

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const problems = [];

const check = (ok, good, bad) => {
  console.log(ok ? `✅ ${good}` : `❌ ${bad}`);
  if (!ok) problems.push(bad);
};

console.log('\n🔍 Checking Tulip setup...\n');

const nodeMajor = Number(process.versions.node.split('.')[0]);
check(nodeMajor >= 22, `Node.js ${process.version}`, `Node.js ${process.version} is too old: install version 22 or newer`);

const installed = fs.existsSync(path.join(root, 'node_modules'));
check(installed, 'Dependencies installed', 'Dependencies are missing: run npm install');

const hasEnv = fs.existsSync(path.join(root, '.env'));
check(hasEnv, '.env file exists', '.env file not found: run npm run setup:env');

if (installed && hasEnv) {
  require('dotenv').config({ path: path.join(root, '.env') });
  const { missingEnv } = require('./config/env');
  const missing = missingEnv();
  check(missing.length === 0, 'Required settings are filled in', `.env has no value for: ${missing.join(', ')}`);
}

if (problems.length === 0) {
  console.log('\n🎉 Ready. Next: npm run db:check, then npm run dev:api and npm run dev in two terminals.\n');
} else {
  console.log(`\n⚠️  ${problems.length} thing(s) to fix before starting.\n`);
  process.exitCode = 1;
}
