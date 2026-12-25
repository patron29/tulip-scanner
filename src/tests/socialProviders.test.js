import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { providerAvailable, signInWithApple, signInWithGoogle } from '../services/socialProviders';

// The browser would load these scripts from Google and Apple. Here `load`
// decides what happens and what the script leaves behind on `window`.
let load;
beforeEach(() => {
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'google-id');
  vi.stubEnv('VITE_APPLE_CLIENT_ID', 'apple-id');
  load = vi.fn((script) => script.onload());
  vi.spyOn(document.head, 'appendChild').mockImplementation((script) => {
    load(script);
    return script;
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  document.getElementById('gis-client')?.remove();
  delete window.google;
  delete window.AppleID;
});

test('a provider without a client id is not offered and does not load anything', async () => {
  expect(providerAvailable('google')).toBe(true);
  expect(providerAvailable('apple')).toBe(true);
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
  vi.stubEnv('VITE_APPLE_CLIENT_ID', '');
  expect(providerAvailable('google')).toBe(false);
  expect(providerAvailable('apple')).toBe(false);
  await expect(signInWithGoogle()).rejects.toThrow('Google sign-in is not available yet.');
  await expect(signInWithApple()).rejects.toThrow('Apple sign-in is not available yet.');
  expect(load).not.toHaveBeenCalled();
});

describe('Google', () => {
  const google = ({ response, shown = true, skipped = false } = {}) => {
    let callback;
    window.google = {
      accounts: {
        id: {
          initialize: vi.fn((options) => { callback = options.callback; }),
          prompt: vi.fn((notify) => {
            notify({ isNotDisplayed: () => !shown, isSkippedMoment: () => skipped });
            if (shown && !skipped) callback(response);
          }),
        },
      },
    };
    return window.google.accounts.id;
  };

  test('gives the token Google made for this app', async () => {
    const id = google({ response: { credential: 'token' } });
    await expect(signInWithGoogle()).resolves.toBe('token');
    expect(id.initialize).toHaveBeenCalledWith(expect.objectContaining({ client_id: 'google-id' }));
    expect(load.mock.calls[0][0].src).toBe('https://accounts.google.com/gsi/client');
  });

  test.each([
    ['cancelled', { response: {} }, 'cancelled'],
    ['blocked', { shown: false }, 'blocked'],
    ['skipped', { skipped: true }, 'blocked'],
  ])('explains a prompt that was %s', async (_case, state, message) => {
    google(state);
    await expect(signInWithGoogle()).rejects.toThrow(message);
  });

  test('explains a script that did not load, or loaded without its parts', async () => {
    await expect(signInWithGoogle()).rejects.toThrow('failed to load');
    load.mockImplementation((script) => script.onerror());
    await expect(signInWithGoogle()).rejects.toThrow('Failed to load https://accounts.google.com');
  });

  test('does not load the script a second time', async () => {
    const script = document.createElement('script');
    script.id = 'gis-client';
    document.body.append(script);
    google({ response: { credential: 'token' } });
    await signInWithGoogle();
    expect(load).not.toHaveBeenCalled();
  });
});

describe('Apple', () => {
  const apple = (response) => {
    window.AppleID = { auth: { init: vi.fn(), signIn: vi.fn(async () => response) } };
    return window.AppleID.auth;
  };
  const authorization = { id_token: 'token' };

  test('gives the token and the name of a first sign-in', async () => {
    const auth = apple({ authorization, user: JSON.stringify({ name: { firstName: 'Sam', lastName: 'Smith' } }) });
    await expect(signInWithApple()).resolves.toEqual({ idToken: 'token', name: 'Sam Smith' });
    expect(auth.init).toHaveBeenCalledWith(expect.objectContaining({ clientId: 'apple-id', redirectURI: window.location.origin }));
  });

  test.each([
    ['no person', undefined],
    ['no name', '{}'],
    ['something broken', '{broken'],
  ])('signs in with %s as well', async (_case, user) => {
    apple({ authorization, user });
    await expect(signInWithApple()).resolves.toEqual({ idToken: 'token', name: undefined });
  });

  test('explains a cancelled sign-in and a script without its parts', async () => {
    apple({});
    await expect(signInWithApple()).rejects.toThrow('cancelled');
    delete window.AppleID;
    await expect(signInWithApple()).rejects.toThrow('failed to load');
  });
});
