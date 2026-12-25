import React from 'react';
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import authService from '../services/authService';

const social = vi.hoisted(() => ({ signInWithGoogle: vi.fn(), signInWithApple: vi.fn() }));
vi.mock('../services/socialProviders', () => social);

const NOW = new Date(2026, 2, 15, 12);
const USER = { id: 'u1', email: 'sam@example.com', name: 'Sam', tier: 'free', scansRemaining: 0, scansThisMonth: 5, lastResetDate: NOW.toISOString() };

const signedIn = (fields) => {
  localStorage.setItem('token', 't-1');
  localStorage.setItem('user', JSON.stringify({ ...USER, ...fields }));
};
const open = () => renderHook(() => useAuth(), { wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider> }).result;
const stored = () => JSON.parse(localStorage.getItem('user'));
const answer = (body, ok = true) =>
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok, status: ok ? 200 : 400, json: async () => body })));
const full = () => Object.assign(new Error('full'), { name: 'QuotaExceededError' });

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
  for (const method of ['log', 'warn', 'error']) vi.spyOn(console, method).mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test('useAuth outside the provider says what is wrong', () => {
  expect(() => renderHook(() => useAuth())).toThrow('useAuth must be used within an AuthProvider');
});

describe('coming back to the app', () => {
  test('the same person is still signed in, with the same scans', () => {
    signedIn();
    expect(open().current.user).toMatchObject({ id: 'u1', scansRemaining: 0, scansThisMonth: 5 });
  });

  test('an id that is stored as _id is understood', () => {
    signedIn({ id: undefined, _id: 'old' });
    expect(open().current.user.id).toBe('old');
  });

  test('without a token nobody is signed in, and the leftovers are removed', () => {
    signedIn();
    localStorage.removeItem('token');
    expect(open().current.user).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });

  test('a session that cannot be read is closed, even when closing fails too', () => {
    signedIn();
    vi.spyOn(authService, 'getStoredUser').mockImplementation(() => { throw new Error('blocked'); });
    const logout = vi.spyOn(authService, 'logout').mockImplementation(() => { throw new Error('blocked'); });
    const result = open();
    expect(logout).toHaveBeenCalled();
    expect(result.current).toMatchObject({ user: null, loading: false });
  });
});

describe('a new month', () => {
  const lastMoment = new Date(2026, 1, 28, 23, 59, 59).toISOString();

  test.each([['free', 5], ['basic', 100], ['premium', Infinity]])('gives the %s plan %s scans', (tier, scans) => {
    signedIn({ tier, lastResetDate: lastMoment });
    expect(open().current.user).toMatchObject({ scansRemaining: scans, scansThisMonth: 0 });
    expect(stored().lastResetDate).toBe(NOW.toISOString());
  });

  test('is seen when only the year differs', () => {
    signedIn({ lastResetDate: new Date(2025, 2, 15).toISOString() });
    expect(open().current.user.scansRemaining).toBe(5);
  });

  test('makes room when the storage is full', () => {
    signedIn({ lastResetDate: lastMoment });
    localStorage.setItem('tulip_saved_products', '[]');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw full(); });
    expect(open().current.user.scansRemaining).toBe(5);
    expect(stored().scansRemaining).toBe(5);
    expect(localStorage.getItem('tulip_saved_products')).toBeNull();
  });

  test.each([['stays full', full], ['is blocked', () => new Error('blocked')]])(
    'still counts for this visit when the storage %s',
    (_case, error) => {
      signedIn({ lastResetDate: lastMoment });
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw error(); });
      expect(open().current.user.scansRemaining).toBe(5);
    }
  );
});

describe('counting scans', () => {
  test('stops at 0 and never goes below', () => {
    signedIn({ scansRemaining: 1, scansThisMonth: 4 });
    const result = open();
    act(() => result.current.decrementScans());
    act(() => result.current.decrementScans());
    expect(result.current.user).toMatchObject({ scansRemaining: 0, scansThisMonth: 5 });
    expect(stored().scansRemaining).toBe(0);
  });

  test('takes over what the server says', () => {
    signedIn();
    const result = open();
    act(() => result.current.syncScans(3, 2));
    expect(stored()).toMatchObject({ scansRemaining: 3, scansThisMonth: 2 });
    act(() => result.current.syncScans(1));
    expect(result.current.user).toMatchObject({ scansRemaining: 1, scansThisMonth: 2 });
    act(() => result.current.syncScans(undefined, 9));
    expect(result.current.user.scansThisMonth).toBe(2);
  });

  test('does nothing for somebody without an account', () => {
    const result = open();
    act(() => {
      result.current.decrementScans();
      result.current.syncScans(3, 2);
    });
    expect(result.current.user).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });

  test.each([full, () => new Error('blocked')])('goes on when it cannot be stored', (error) => {
    signedIn({ scansRemaining: 3 });
    const result = open();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw error(); });
    act(() => result.current.decrementScans());
    expect(result.current.user.scansRemaining).toBe(2);
    act(() => result.current.syncScans(1, 4));
    expect(result.current.user.scansRemaining).toBe(1);
  });
});

describe('signing in with Google or Apple', () => {
  const signIn = async (result, provider) => {
    let outcome;
    await act(async () => { outcome = await result.current.socialLogin(provider); });
    return outcome;
  };

  test.each([
    ['google', () => social.signInWithGoogle.mockResolvedValue('id-token'), { idToken: 'id-token' }],
    ['apple', () => social.signInWithApple.mockResolvedValue({ idToken: 'id-token', name: 'Sam' }), { idToken: 'id-token', name: 'Sam' }],
  ])('%s: our own API checks the token', async (provider, prepare, body) => {
    prepare();
    answer({ data: { token: 't-2', user: USER } });
    const result = open();
    expect((await signIn(result, provider)).success).toBe(true);
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual(body);
    expect(result.current.user.email).toBe('sam@example.com');
  });

  test('a refusal keeps the person signed out and says why', async () => {
    social.signInWithGoogle.mockRejectedValue(new Error('Google sign-in was cancelled.'));
    const result = open();
    expect(await signIn(result, 'google')).toEqual({ success: false, error: 'Google sign-in was cancelled.' });
    expect(result.current).toMatchObject({ user: null, error: 'Google sign-in was cancelled.' });
    act(() => result.current.clearError());
    expect(result.current.error).toBeNull();

    social.signInWithGoogle.mockRejectedValue(new Error(''));
    expect((await signIn(result, 'google')).error).toMatch(/Social login failed/);
    expect((await signIn(result, 'myspace')).error).toBe('Unsupported provider');
  });
});

describe('the rest of the account', () => {
  test('a failed sign-in gives the reason and leaves nobody signed in', async () => {
    answer({ message: 'Invalid credentials' }, false);
    const result = open();
    let outcome;
    await act(async () => { outcome = await result.current.login('sam@example.com', 'wrong'); });
    expect(outcome).toEqual({ success: false, error: 'Invalid credentials' });
    expect(result.current).toMatchObject({ user: null, loading: false, error: 'Invalid credentials' });
  });

  test('changing the plan needs an account, and keeps the old plan when it fails', async () => {
    const result = open();
    expect(await result.current.upgradeTier('basic')).toEqual({ success: false, error: 'User not logged in' });

    signedIn();
    const member = open();
    answer({ message: 'Paid plans are not available yet.' }, false);
    let outcome;
    await act(async () => { outcome = await member.current.upgradeTier('basic'); });
    expect(outcome.error).toBe('Paid plans are not available yet.');
    expect(member.current.user.tier).toBe('free');

    answer({ data: { user: { ...USER, tier: 'basic', scansRemaining: 95 } } });
    await act(async () => { outcome = await member.current.upgradeTier('basic'); });
    expect(outcome.success).toBe(true);
    expect(member.current.user).toMatchObject({ tier: 'basic', scansRemaining: 95 });
  });

  test('resetting the password reports what the service answers', async () => {
    const result = open();
    let outcome;
    await act(async () => { outcome = await result.current.resetPassword('sam@example.com'); });
    expect(outcome.success).toBe(false);
    vi.spyOn(authService, 'resetPassword').mockResolvedValue({ message: 'Sent' });
    await act(async () => { outcome = await result.current.resetPassword('sam@example.com'); });
    expect(outcome).toEqual({ success: true, message: 'Sent' });
  });

  test('signing out removes everything of this person from the device, and nothing else', () => {
    signedIn();
    for (const key of ['tulipSettings', 'tulip_saved_products', 'rateLimit_scan', 'another-app']) localStorage.setItem(key, '{}');
    const result = open();
    act(() => result.current.logout());
    expect(result.current.user).toBeNull();
    expect(Object.keys(localStorage)).toEqual(['another-app']);
  });

  test('signing out works when the storage refuses', () => {
    signedIn();
    const result = open();
    vi.spyOn(authService, 'logout').mockReturnValue(true);
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('blocked'); });
    act(() => result.current.logout());
    expect(result.current.user).toBeNull();
  });
});
