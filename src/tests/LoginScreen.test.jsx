import React from 'react';
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginScreen from '../components/LoginScreen';

const auth = vi.hoisted(() => ({ login: vi.fn(), register: vi.fn(), socialLogin: vi.fn(), clearError: vi.fn(), error: null }));
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => auth }));

const PASSWORD = 'Str0ng!pass';
let onClose;
let user;

beforeEach(() => {
  vi.resetAllMocks();
  auth.error = null;
  onClose = vi.fn();
  user = userEvent.setup();
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
  vi.stubEnv('VITE_APPLE_CLIENT_ID', '');
});
afterEach(() => vi.unstubAllEnvs());

const open = (props) => render(<LoginScreen onClose={onClose} {...props} />);
const press = (name) => user.click(screen.getByRole('button', { name }));
const fill = async (fields) => {
  for (const [label, value] of Object.entries(fields)) await user.type(screen.getByLabelText(label), value);
};

describe('signing in', () => {
  test('sends the address and password and closes', async () => {
    auth.login.mockResolvedValue({ success: true });
    open();
    await fill({ Email: 'sam@example.com', Password: 'old1' }); // an old password need not meet today's rules
    await press('Sign in');
    expect(auth.login).toHaveBeenCalledWith('sam@example.com', 'old1');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('says what is missing beside the field, and sends nothing', async () => {
    open();
    await press('Sign in');
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Email is required');
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Password is required');
    expect(auth.login).not.toHaveBeenCalled();
  });

  test('stays open with the reason when it is refused', async () => {
    auth.login.mockResolvedValue({ success: false, error: 'Invalid credentials' });
    open();
    await fill({ Email: 'sam@example.com', Password: 'x' });
    await press('Sign in');
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials');
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Email')).toHaveValue('sam@example.com');
  });

  test.each([
    ['Failed to fetch', 'Network error. Please check your internet connection.'],
    ['Request timeout', 'Request timed out. Please try again.'],
    ['Odd', 'Odd'],
    ['', 'An unexpected error occurred. Please try again.'],
  ])('explains the unexpected error "%s"', async (message, shown) => {
    auth.login.mockRejectedValue(new Error(message));
    open();
    await fill({ Email: 'sam@example.com', Password: 'x' });
    await press('Sign in');
    expect(await screen.findByRole('alert')).toHaveTextContent(shown);
  });

  test('a second press while it is busy sends nothing more', async () => {
    let finish;
    auth.login.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    open();
    await fill({ Email: 'sam@example.com', Password: 'x' });
    await press('Sign in');
    expect(screen.getByRole('button', { name: 'One moment…' })).toBeDisabled();
    await user.type(screen.getByLabelText('Password'), '{Enter}');
    expect(auth.login).toHaveBeenCalledTimes(1);
    finish({ success: true });
  });

  test('shows and hides the password', async () => {
    open();
    await press('Show password');
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text');
    await press('Hide password');
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
  });

  test('a forgotten password gets an honest answer', async () => {
    open();
    await press('Forgot password?');
    expect(screen.getByRole('status')).toHaveTextContent('Password reset is not available yet');
  });

  test('shows an error that the account already had', () => {
    auth.error = 'Session expired';
    open();
    expect(screen.getByRole('alert')).toHaveTextContent('Session expired');
  });
});

describe('making an account', () => {
  const register = { initialMode: 'register' };
  const complete = { Name: 'Sam', Email: 'sam@example.com', Password: PASSWORD, 'Password again': PASSWORD };

  test('sends name, address and password once the terms are accepted', async () => {
    auth.register.mockResolvedValue({ success: true });
    open(register);
    await fill(complete);
    await press('Create account');
    expect(screen.getByLabelText('I agree to the')).toHaveAccessibleDescription(/must agree/);
    expect(auth.register).not.toHaveBeenCalled();

    await user.click(screen.getByLabelText('I agree to the'));
    await press('Create account');
    expect(auth.register).toHaveBeenCalledWith('sam@example.com', PASSWORD, 'Sam');
    expect(onClose).toHaveBeenCalled();
  });

  test('refuses a weak password, two that differ, and an empty name', async () => {
    open(register);
    await fill({ Name: '  ', Email: 'sam@example.com', Password: 'weak', 'Password again': 'other' });
    await press('Create account');
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('Name is required');
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(/at least 8 characters/);
    expect(screen.getByLabelText('Password again')).toHaveAccessibleDescription('Passwords do not match');
    expect(auth.register).not.toHaveBeenCalled();
  });

  test.each([['abc', 'Weak'], ['Password1!', 'Medium'], ['Tr1cky&Longer&Password', 'Strong']])('calls "%s" %s', async (password, word) => {
    open(register);
    await fill({ Password: password });
    expect(screen.getByText('Password strength:').parentElement).toHaveTextContent(word);
  });

  test('switching forgets the passwords and the errors, not the address', async () => {
    open();
    await fill({ Email: 'sam@example.com' });
    await press('Sign in');
    await press('Create an account');
    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
    expect(screen.queryByText('Password is required')).toBeNull();
    await fill({ Password: PASSWORD });
    await press('I already have an account');
    expect(screen.getByLabelText('Password')).toHaveValue('');
    expect(screen.getByLabelText('Email')).toHaveValue('sam@example.com');
    expect(auth.clearError).toHaveBeenCalled();
  });

  test.each(['login', 'register'])('the terms and the privacy policy open and close from %s', async (initialMode) => {
    open({ initialMode });
    for (const [link, title] of [[/^Terms/, 'Terms of Service'], ['Privacy Policy', 'Privacy Policy']]) {
      await press(link);
      const dialog = screen.getByRole('dialog', { name: title });
      expect(within(dialog).getAllByRole('heading', { level: 3 }).length).toBeGreaterThan(3);
      await user.click(within(dialog).getByRole('button', { name: `Close ${title}` }));
      expect(screen.queryByRole('dialog', { name: title })).toBeNull();
    }
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('Google and Apple', () => {
  test('are offered only when they are set up', () => {
    vi.stubEnv('VITE_APPLE_CLIENT_ID', 'apple-id');
    open();
    expect(screen.getByRole('button', { name: 'Continue with Apple' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continue with Google' })).toBeNull();
  });

  test('closes after signing in, once', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'google-id');
    let finish;
    auth.socialLogin.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    open();
    await press('Continue with Google');
    expect(auth.socialLogin).toHaveBeenCalledWith('google');
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeDisabled();
    await user.type(screen.getByLabelText('Password'), 'x{Enter}');
    expect(auth.login).not.toHaveBeenCalled();
    finish({ success: true });
    await vi.waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  test.each([
    [() => auth.socialLogin.mockResolvedValue({ success: false, error: 'Cancelled' }), 'Cancelled'],
    [() => auth.socialLogin.mockRejectedValue(new Error('Failed to fetch')), 'Network error'],
    [() => auth.socialLogin.mockRejectedValue(new Error('Odd')), 'Odd'],
    [() => auth.socialLogin.mockRejectedValue(new Error('')), 'Social login failed'],
  ])('explains a failure', async (fail, shown) => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'google-id');
    fail();
    open();
    await press('Continue with Google');
    expect(await screen.findByRole('alert')).toHaveTextContent(shown);
    expect(onClose).not.toHaveBeenCalled();
  });
});
