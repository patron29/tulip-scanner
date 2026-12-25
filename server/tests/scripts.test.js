const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const mongoose = require('mongoose');

const saved = { ...process.env };
let output;

beforeEach(() => {
  output = [];
  const keep = (...args) => output.push(args.join(' '));
  jest.spyOn(console, 'log').mockImplementation(keep);
  jest.spyOn(console, 'error').mockImplementation(keep);
});
afterEach(() => {
  jest.restoreAllMocks();
  for (const key of Object.keys(process.env)) if (!(key in saved)) delete process.env[key];
  Object.assign(process.env, saved);
  process.exitCode = undefined;
});

// Loads a new copy of a script. The scripts read .env themselves; here nothing
// may come from it.
const loadScript = (file, mocks = {}) => {
  const all = { dotenv: { config: jest.fn() }, ...mocks };
  try {
    jest.isolateModules(() => {
      for (const [name, value] of Object.entries(all)) jest.doMock(name, () => value);
      require(file);
    });
  } finally {
    for (const name of Object.keys(all)) jest.dontMock(name);
  }
};

// Runs a script and waits until it leaves with process.exit(code).
const runScript = (file, mocks) =>
  new Promise((resolve) => {
    jest.spyOn(process, 'exit').mockImplementation(resolve);
    loadScript(file, mocks);
  });

const text = () => output.join('\n');

describe('npm run db:reset', () => {
  // Always a made-up database: this script deletes everything it can reach.
  const run = async (answer) => {
    const db = {
      listCollections: () => ({ toArray: async () => [{ name: 'users' }, { name: 'scans' }] }),
      dropCollection: jest.fn(async () => true),
    };
    const fake = { connect: jest.fn(async () => {}), connection: { db, close: jest.fn(async () => {}) } };
    // Leaving has to stop the script here too, or it would go on after "no"
    const code = await new Promise((resolve, reject) => {
      jest.spyOn(process, 'exit').mockImplementation((status) => {
        resolve(status);
        throw new Error('left');
      });
      const readline = {
        createInterface: () => ({
          question: (_text, reply) => reply(answer).catch((error) => error.message !== 'left' && reject(error)),
          close: jest.fn(),
        }),
      };
      loadScript('../scripts/reset-db', { mongoose: fake, readline });
    });
    return { code, fake, dropped: db.dropCollection.mock.calls.map(([name]) => name) };
  };

  test('"yes" empties the database', async () => {
    const { code, dropped } = await run('YES');
    expect(code).toBe(0);
    expect(dropped).toEqual(['users', 'scans']);
  });

  test.each(['no', '', 'y', ' yes'])('the answer "%s" deletes nothing', async (answer) => {
    const { code, fake, dropped } = await run(answer);
    expect(code).toBe(0);
    expect(fake.connect).not.toHaveBeenCalled();
    expect(dropped).toEqual([]);
    expect(text()).toContain('Reset cancelled');
  });

  test('shows which database it is, without the password', async () => {
    process.env.MONGODB_URI = 'mongodb+srv://someone:hunter2@cluster.example/tulip?retryWrites=true';
    await run('yes');
    expect(text()).toContain('Database: cluster.example/tulip');
    expect(text()).not.toMatch(/hunter2|someone/);
  });

  test('says when no database is named', async () => {
    delete process.env.MONGODB_URI;
    await run('yes');
    expect(text()).toContain('MONGODB_URI is not set');
  });

  test('refuses in production', async () => {
    process.env.NODE_ENV = 'production';
    jest.spyOn(process, 'exit').mockImplementation((code) => { throw new Error(`exit ${code}`); });
    const connect = jest.fn();
    expect(() => loadScript('../scripts/reset-db', { mongoose: { connect } })).toThrow('exit 1');
    expect(connect).not.toHaveBeenCalled();
  });
});

describe('npm run db:seed', () => {
  // The in-memory database of the tests, under a name of its own
  const uri = () => process.env.MONGODB_TEST_URI.replace('tulip_test', 'tulip_seed_test');
  const products = async () => {
    const connection = await mongoose.createConnection(uri()).asPromise();
    const found = await connection.db.collection('products').find().toArray();
    await connection.close();
    return found;
  };

  test('adds the sample products, and running it again adds none', async () => {
    process.env.MONGODB_URI = uri();
    expect(await runScript('../scripts/seed-products')).toBe(0);
    const first = await products();
    expect(first.find(({ barcode }) => barcode === '012000161551').name).toBe('Coca-Cola Classic 12pk');

    expect(await runScript('../scripts/seed-products')).toBe(0);
    expect(await products()).toHaveLength(first.length);
    expect(text()).toContain(`Updated ${first.length} existing products`);
  });

  test('ends with an error when there is no database', async () => {
    const mongooseDown = { connect: async () => { throw new Error('unreachable'); } };
    expect(await runScript('../scripts/seed-products', { mongoose: mongooseDown })).toBe(1);
    expect(text()).toContain('unreachable');
  });
});

describe('npm run db:check', () => {
  test('succeeds with a database, and shows no value of a secret', async () => {
    process.env.JWT_SECRET = 'do-not-show-this';
    expect(await runScript('../test-connection')).toBe(0);
    expect(text()).toContain('connection successful');
    expect(text()).not.toContain('do-not-show-this');
    expect(text()).not.toContain(process.env.MONGODB_URI);
  });

  test('names what is missing and ends with an error', async () => {
    for (const key of ['PORT', 'NODE_ENV', 'MONGODB_URI', 'JWT_SECRET', 'FRONTEND_URL']) delete process.env[key];
    const mongooseDown = { connect: async () => { throw new Error('unreachable'); } };
    expect(await runScript('../test-connection', { mongoose: mongooseDown })).toBe(1);
    expect(text()).toMatch(/MONGODB_URI: ❌ Not set/);
    expect(text()).toMatch(/JWT_SECRET: ❌ Not set/);
    expect(text()).toContain('unreachable');
  });
});

describe('npm run setup:check', () => {
  const run = ({ nodeModules = true, env = true, version = '22.0.0' } = {}) => {
    const root = path.resolve(__dirname, '../..');
    const answers = { [path.join(root, '.env')]: env, [path.join(root, 'node_modules')]: nodeModules };
    const { existsSync } = fs;
    jest.spyOn(fs, 'existsSync').mockImplementation((file) => answers[file] ?? existsSync(file));
    const versions = Object.getOwnPropertyDescriptor(process, 'versions');
    Object.defineProperty(process, 'versions', { ...versions, value: { ...process.versions, node: version } });
    loadScript('../setup-check');
    Object.defineProperty(process, 'versions', versions);
    const code = process.exitCode;
    process.exitCode = undefined;
    return code;
  };

  test('is content when everything is there', () => {
    expect(run()).toBeUndefined();
    expect(text()).toContain('Ready');
  });

  test.each([
    ['an old Node.js', { version: '20.1.0' }, 'too old'],
    ['missing packages', { nodeModules: false }, 'npm install'],
    ['a missing .env', { env: false }, 'npm run setup:env'],
  ])('reports %s', (_case, state, advice) => {
    expect(run(state)).toBe(1);
    expect(text()).toContain(advice);
    expect(text()).toContain('1 thing(s) to fix');
  });

  test('names a setting without a value', () => {
    delete process.env.JWT_SECRET;
    expect(run()).toBe(1);
    expect(text()).toContain('.env has no value for: JWT_SECRET');
  });
});

describe('npm run setup:env', () => {
  test('makes .env once, with a secret of its own, readable by you alone', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tulip-setup-'));
    fs.mkdirSync(path.join(root, 'server/scripts'), { recursive: true });
    fs.copyFileSync(path.join(__dirname, '../scripts/create-env.js'), path.join(root, 'server/scripts/create-env.js'));
    fs.copyFileSync(path.join(__dirname, '../../.env.example'), path.join(root, '.env.example'));
    const run = () => execFileSync(process.execPath, [path.join(root, 'server/scripts/create-env.js')], { encoding: 'utf8' });

    expect(run()).toContain('Created .env');
    const env = fs.readFileSync(path.join(root, '.env'), 'utf8');
    expect(env).toMatch(/^JWT_SECRET=[0-9a-f]{96}$/m);
    expect(fs.statSync(path.join(root, '.env')).mode & 0o077).toBe(0);

    expect(run()).toContain('already exists');
    expect(fs.readFileSync(path.join(root, '.env'), 'utf8')).toBe(env);
    fs.rmSync(root, { recursive: true });
  });
});
