import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import authService from '../services/authService';

const answer = { token: 't', user: { id: '1', email: 'sam@example.com', name: 'Sam', tier: 'free', scansRemaining: 0, scansThisMonth: 5 } };

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ success: true, data: answer }) })));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const sentEmail = () => JSON.parse(fetch.mock.calls[0][1].body).email;

describe('the email address', () => {
  test.each([
    ['sign-in', (email) => authService.login(email, 'x')],
    ['sign-up', (email) => authService.register(email, 'Str0ng!pass', 'Sam')],
  ])('%s sends the address as typed, not a different one', async (_name, send) => {
    await send(' José!Sam@Example.com ');
    expect(sentEmail()).toBe('josé!sam@example.com');
  });

  test('one that is not allowed is refused, not changed', async () => {
    await expect(authService.login("o'brien@example.com", 'x')).rejects.toThrow(/invalid characters/);
    expect(fetch).not.toHaveBeenCalled();
  });
});

test('scans start again in a new month after signing in with none left', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 0, 20) });
  await authService.login('sam@example.com', 'x');

  vi.setSystemTime(new Date(2026, 1, 2));
  const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });
  await waitFor(() => expect(result.current.user?.scansRemaining).toBe(5));
});
