import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import authService from '../services/authService';
import SubscriptionScreen from '../components/SubscriptionScreen';

vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: '1', tier: 'premium', scansThisMonth: 2, scansRemaining: 'unlimited' } }),
}));

const answer = (body, ok = true) => {
  globalThis.fetch = vi.fn().mockResolvedValue({ ok, status: ok ? 200 : 402, json: async () => body });
};
const user = { id: '1', email: 'a@example.com', name: 'A', tier: 'free', scansRemaining: 5 };

beforeEach(() => localStorage.setItem('token', 'test-token'));
afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('authService.updateUserTier', () => {
  test('going back to free calls the downgrade route', async () => {
    answer({ success: true, data: { user } });
    expect((await authService.updateUserTier('free')).tier).toBe('free');
    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/auth\/downgrade$/),
      expect.objectContaining({ method: 'PUT' })
    );
  });

  test('passes on why a paid plan was refused', async () => {
    answer({ success: false, message: 'Paid plans are not available yet.' }, false);
    await expect(authService.updateUserTier('premium')).rejects.toThrow('Paid plans are not available yet.');
    expect(fetch.mock.calls[0][0]).toMatch(/\/auth\/upgrade$/);
  });
});

describe('SubscriptionScreen', () => {
  test('"Cancel Subscription" asks, then changes to free without claiming success itself', () => {
    const onUpgrade = vi.fn();
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => {});
    render(<SubscriptionScreen setCurrentScreen={() => {}} onUpgrade={onUpgrade} />);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel Subscription' }));
    expect(onUpgrade).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    expect(onUpgrade).toHaveBeenCalledWith('free');
    expect(alert).not.toHaveBeenCalled();
  });
});
