import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import authService from '../services/authService';

const USER = { id: 'u1', email: 'sam@example.com', name: 'Sam', tier: 'free', scansRemaining: 5, scansThisMonth: 0 };
const PASSWORD = 'Str0ng!pass';

const answer = (body, status = 200) => {
  const fetch = vi.fn(async () => ({ ok: status < 400, status, json: async () => body }));
  vi.stubGlobal('fetch', fetch);
  return fetch;
};
const signedIn = (user = USER, token = 't-1') => ({ success: true, data: { token, user } });
const sent = (fetch) => ({ url: fetch.mock.calls[0][0], ...fetch.mock.calls[0][1], body: JSON.parse(fetch.mock.calls[0][1].body) });
const stored = () => JSON.parse(localStorage.getItem('user'));

beforeEach(() => {
  for (const method of ['log', 'warn', 'error']) vi.spyOn(console, method).mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// The three ways in answer alike and must fail alike
const WAYS_IN = [
  ['register', () => authService.register('sam@example.com', PASSWORD, 'Sam'), '/auth/signup', 'Registration failed'],
  ['login', () => authService.login('sam@example.com', PASSWORD), '/auth/login', 'Login failed'],
  ['Google', () => authService.socialLogin('google', 'id-token'), '/auth/google', 'Social login failed'],
  ['Apple', () => authService.socialLogin('apple', 'id-token', 'Sam'), '/auth/apple', 'Social login failed'],
];

describe.each(WAYS_IN)('%s', (_name, enter, path, fallback) => {
  test('keeps the token and the person', async () => {
    const fetch = answer(signedIn());
    expect(await enter()).toMatchObject({ token: 't-1', user: USER });
    expect(sent(fetch)).toMatchObject({ url: expect.stringMatching(new RegExp(`${path}$`)), method: 'POST' });
    expect(localStorage.getItem('token')).toBe('t-1');
    expect(stored()).toMatchObject(USER);
  });

  test('passes on why it was refused, and stores nothing', async () => {
    answer({ success: false, message: 'Not today' }, 401);
    await expect(enter()).rejects.toThrow('Not today');
    answer({ success: false }, 500);
    await expect(enter()).rejects.toThrow(fallback);
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });

  test('refuses an answer without a person or without a token', async () => {
    answer({ success: true, data: { token: 't-1' } });
    await expect(enter()).rejects.toThrow('Invalid user data');
    answer(signedIn(USER, null));
    await expect(enter()).rejects.toThrow('No token received');
    expect(localStorage.getItem('token')).toBeNull();
  });

  test('explains a lost connection', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    await expect(enter()).rejects.toThrow('Unable to connect to server');
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await expect(enter()).rejects.toThrow('No internet connection');
  });
});

describe('what is sent', () => {
  test('registering tidies the name and lowercases the address, not the password', async () => {
    const fetch = answer(signedIn());
    await authService.register('  Sam@Example.com ', PASSWORD, '  Sam \n Smith ');
    expect(sent(fetch).body).toEqual({ email: 'sam@example.com', password: PASSWORD, name: 'Sam Smith' });
  });

  test.each([
    ['an address that is not one', () => authService.register('nope', PASSWORD, 'Sam'), 'Invalid email format'],
    ['no address', () => authService.register(undefined, PASSWORD, 'Sam'), 'Email is required'],
    ['a weak password', () => authService.register('sam@example.com', 'weak', 'Sam'), 'at least 8 characters'],
    ['signing in without an address', () => authService.login(undefined, PASSWORD), 'Email is required'],
    ['a provider we do not know', () => authService.socialLogin('myspace', 'x'), 'Unsupported provider'],
  ])('%s never reaches the server', async (_case, call, message) => {
    const fetch = answer(signedIn());
    await expect(call()).rejects.toThrow(message);
    expect(fetch).not.toHaveBeenCalled();
  });

  test('Google sends the token only, and Apple a name when there is one', async () => {
    let fetch = answer(signedIn());
    await authService.socialLogin('google', 'id-token', 'Ignored');
    expect(sent(fetch).body).toEqual({ idToken: 'id-token' });
    fetch = answer(signedIn());
    await authService.socialLogin('apple', 'id-token');
    expect(sent(fetch).body).toEqual({ idToken: 'id-token' });
  });
});

test('a server that never answers is given up after 30 seconds', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', vi.fn((_url, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
  })));
  const result = expect(authService.login('sam@example.com', 'x')).rejects.toThrow('Request timeout - please try again');
  await vi.advanceTimersByTimeAsync(30000);
  await result;
});

test('an error without a message still says something', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error(''); }));
  await expect(authService.login('sam@example.com', 'x')).rejects.toThrow('An unexpected error occurred');
});

describe('getCurrentUser', () => {
  beforeEach(() => localStorage.setItem('token', 't-1'));

  test('asks with the token and stores the answer', async () => {
    const fetch = answer({ data: { user: { ...USER, scansRemaining: 2 } } });
    expect(await authService.getCurrentUser()).toMatchObject({ scansRemaining: 2 });
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer t-1');
    expect(stored().scansRemaining).toBe(2);
  });

  test('a refused token signs out; a server problem does not', async () => {
    answer({}, 500);
    await expect(authService.getCurrentUser()).rejects.toThrow('Failed to get user');
    expect(authService.isAuthenticated()).toBe(true);
    answer({ message: 'Token expired' }, 401);
    await expect(authService.getCurrentUser()).rejects.toThrow('Token expired');
    expect(authService.isAuthenticated()).toBe(false);
  });

  test('refuses an answer without a person', async () => {
    answer({ data: {} });
    await expect(authService.getCurrentUser()).rejects.toThrow('Invalid user data');
  });

  test('needs a token', async () => {
    localStorage.clear();
    const fetch = answer({});
    await expect(authService.getCurrentUser()).rejects.toThrow('No token found');
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('updateUserTier', () => {
  test('sends the plan and stores the new one', async () => {
    localStorage.setItem('token', 't-1');
    const fetch = answer({ data: { user: { ...USER, tier: 'basic', scansRemaining: 100 } } });
    await authService.updateUserTier('basic');
    expect(sent(fetch)).toMatchObject({ method: 'PUT', body: { tier: 'basic' } });
    expect(stored().tier).toBe('basic');
  });

  test('needs a token, and an answer with a person', async () => {
    const fetch = answer({ data: {} });
    await expect(authService.updateUserTier('basic')).rejects.toThrow('No token found');
    expect(fetch).not.toHaveBeenCalled();
    localStorage.setItem('token', 't-1');
    await expect(authService.updateUserTier('basic')).rejects.toThrow('Invalid user data');
    answer({}, 500);
    await expect(authService.updateUserTier('basic')).rejects.toThrow('Upgrade failed');
  });
});

describe('the person stored in the browser', () => {
  const store = (value) => localStorage.setItem('user', typeof value === 'string' ? value : JSON.stringify(value));

  test('is nobody when nothing, or something broken, is stored', () => {
    expect(authService.getStoredUser()).toBeNull();
    store('{broken');
    expect(authService.getStoredUser()).toBeNull();
    store('null');
    expect(authService.getStoredUser()).toBeNull();
  });

  test('gets safe values for whatever is missing or not known', () => {
    store({ tier: 'platinum' });
    expect(authService.getStoredUser()).toMatchObject({ tier: 'free', scansRemaining: 5, name: 'User' });
    store({ id: '1', tier: 'premium', scansRemaining: null });
    expect(authService.getStoredUser().scansRemaining).toBe('unlimited');
  });

  test('keeps the date of the last reset, and no scans left stays 0', () => {
    store({ ...USER, scansRemaining: 0, lastResetDate: '2026-01-05T00:00:00.000Z' });
    expect(authService.getStoredUser()).toMatchObject({ scansRemaining: 0, lastResetDate: '2026-01-05T00:00:00.000Z' });
  });
});

test('signing out forgets the token and the person', () => {
  localStorage.setItem('token', 't-1');
  localStorage.setItem('user', JSON.stringify(USER));
  expect(authService.getToken()).toBe('t-1');
  expect(authService.validateToken()).toBe(true);
  authService.logout();
  expect(authService.getToken()).toBeNull();
  expect(authService.validateToken()).toBe(false);
  expect(authService.getStoredUser()).toBeNull();
});

test('resetting a password says that it does not exist yet', async () => {
  await expect(authService.resetPassword('sam@example.com')).rejects.toThrow('not yet implemented');
});

test('no CSRF token is needed, because the token is sent in a header', () => {
  expect(authService.getCSRFToken()).toBe('not-needed-with-jwt');
  expect(authService.validateCSRFToken()).toBe(true);
});
