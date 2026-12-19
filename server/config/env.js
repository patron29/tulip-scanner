// Settings read from the environment, checked once when the API starts.

const REQUIRED = ['MONGODB_URI', 'JWT_SECRET'];

const missingEnv = (env = process.env) => REQUIRED.filter((key) => !env[key]);

// Say clearly at start what is missing, instead of failing later inside a
// request. A long-running production server stops. On Vercel the process
// must stay up, so /api/health can still answer, and the problem is logged.
const checkEnv = (env = process.env, { log = console, exit = process.exit } = {}) => {
  const missing = missingEnv(env);

  if (missing.length > 0) {
    log.error(`Missing environment variable(s): ${missing.join(', ')}. See docs/DEPLOY.md.`);
    if (env.NODE_ENV === 'production' && !env.VERCEL) exit(1);
  }

  return missing;
};

// FRONTEND_URL is one origin or a comma-separated list. Trailing slashes are
// removed because the browser's Origin header never has one, so a pasted
// "https://app.example.com/" would otherwise never match.
const allowedOrigins = (value = process.env.FRONTEND_URL) => {
  const origins = (value || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return origins.length > 0 ? origins : ['http://localhost:3000'];
};

module.exports = { missingEnv, checkEnv, allowedOrigins };
