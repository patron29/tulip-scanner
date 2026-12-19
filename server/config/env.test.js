const fs = require('fs');
const os = require('os');
const path = require('path');
const { checkEnv, allowedOrigins } = require('./env');
const { createEnv } = require('../scripts/create-env');

describe('checkEnv', () => {
  const run = (env) => {
    const log = { error: jest.fn() };
    const exit = jest.fn();
    return { missing: checkEnv(env, { log, exit }), log, exit };
  };
  const complete = { MONGODB_URI: 'mongodb://localhost/x', JWT_SECRET: 'x' };

  test('is silent when everything is set', () => {
    const { missing, log, exit } = run({ ...complete, NODE_ENV: 'production' });
    expect(missing).toEqual([]);
    expect(log.error).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();
  });

  test('stops a production server and names what is missing', () => {
    const { log, exit } = run({ NODE_ENV: 'production', MONGODB_URI: complete.MONGODB_URI });
    expect(log.error).toHaveBeenCalledWith(expect.stringContaining('JWT_SECRET'));
    expect(exit).toHaveBeenCalledWith(1);
  });

  test('only logs on Vercel and in development', () => {
    expect(run({ NODE_ENV: 'production', VERCEL: '1' }).exit).not.toHaveBeenCalled();
    const dev = run({});
    expect(dev.exit).not.toHaveBeenCalled();
    expect(dev.log.error).toHaveBeenCalled();
  });
});

describe('allowedOrigins', () => {
  test('accepts a comma-separated list and drops trailing slashes', () => {
    expect(allowedOrigins('https://a.example.com/, https://b.example.com')).toEqual([
      'https://a.example.com',
      'https://b.example.com',
    ]);
  });

  test('falls back to the local frontend when empty', () => {
    expect(allowedOrigins('')).toEqual(['http://localhost:3000']);
  });
});

describe('createEnv', () => {
  test('fills in a secret once and never overwrites', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tulip-env-'));
    fs.copyFileSync(path.join(__dirname, '../../.env.example'), path.join(dir, '.env.example'));

    expect(createEnv(dir, 'first')).toBe(true);
    expect(createEnv(dir, 'second')).toBe(false);

    const written = fs.readFileSync(path.join(dir, '.env'), 'utf8');
    expect(written).toMatch(/^JWT_SECRET=first$/m);
    expect(written).toMatch(/^MONGODB_URI=mongodb:\/\/localhost/m);
    fs.rmSync(dir, { recursive: true });
  });
});
