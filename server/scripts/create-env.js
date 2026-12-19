// Create .env from .env.example with a fresh random JWT_SECRET and a local
// database address. Never touches a .env that already exists.
// Run from the project root with: npm run setup:env

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const fillEnv = (example, secret) =>
  example
    .replace(/^MONGODB_URI=$/m, 'MONGODB_URI=mongodb://localhost:27017/tulip')
    .replace(/^JWT_SECRET=$/m, `JWT_SECRET=${secret}`);

const createEnv = (root, secret = crypto.randomBytes(48).toString('hex')) => {
  const target = path.join(root, '.env');
  if (fs.existsSync(target)) return false;
  const example = fs.readFileSync(path.join(root, '.env.example'), 'utf8');
  fs.writeFileSync(target, fillEnv(example, secret), { mode: 0o600 });
  return true;
};

module.exports = { createEnv };

if (require.main === module) {
  const created = createEnv(path.resolve(__dirname, '..', '..'));
  console.log(
    created
      ? '✅ Created .env with a new JWT_SECRET. Change MONGODB_URI if your database is not local.'
      : 'ℹ️  .env already exists, so nothing was changed.'
  );
}
