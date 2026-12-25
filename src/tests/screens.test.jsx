import React from 'react';
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AppHeader from '../components/AppHeader';
import HomeScreen from '../components/HomeScreen';
import PrivacyPolicy from '../components/PrivacyPolicy';
import ProfileScreen from '../components/ProfileScreen';
import SavedScreen from '../components/SavedScreen';
import SettingsScreen from '../components/SettingsScreen';
import SubscriptionScreen from '../components/SubscriptionScreen';
import TermsOfService from '../components/TermsOfService';
import UpgradeModal from '../components/UpgradeModal';
import { DEFAULT_SETTINGS, loadSettings } from '../utils/settings';

const auth = vi.hoisted(() => ({ user: null, logout: vi.fn() }));
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => auth }));

const SAM = { id: '1', name: 'sam', email: 'sam@example.com', tier: 'free', scansRemaining: 3, joinDate: '2026-03-15T12:00:00Z' };
const product = (n, fields) => ({ barcode: `${n}`, name: `Product ${n}`, brand: `Brand ${n}`, category: 'Food', ...fields });
const products = (count) => Array.from({ length: count }, (_, i) => product(i + 1));

let user;
beforeEach(() => {
  auth.user = null;
  auth.logout.mockClear();
  user = userEvent.setup();
});
afterEach(() => vi.restoreAllMocks());
const press = (name) => user.click(screen.getByRole('button', { name }));

describe('AppHeader', () => {
  test('offers to sign in only to somebody who has not', async () => {
    const onShowLogin = vi.fn();
    const { rerender } = render(<AppHeader onShowLogin={onShowLogin} />);
    await press('Sign in');
    expect(onShowLogin).toHaveBeenCalledWith('login');
    auth.user = SAM;
    rerender(<AppHeader onShowLogin={onShowLogin} />);
    expect(screen.queryByRole('button', { name: 'Sign in' })).toBeNull();
  });
});

describe('HomeScreen', () => {
  const open = (props) => {
    const handlers = { setCurrentScreen: vi.fn(), setManualBarcode: vi.fn(), searchByBarcode: vi.fn(), setScannedProduct: vi.fn(), setShowLogin: vi.fn() };
    render(<HomeScreen manualBarcode="" savedProducts={[]} isLoading={false} error="" user={null} remainingScans={0} {...handlers} {...props} />);
    return handlers;
  };

  test('without an account it explains the app, and 0 scans does not matter', async () => {
    const { setCurrentScreen, setShowLogin } = open();
    await press('Scan a product');
    expect(setCurrentScreen).toHaveBeenCalledWith('scanner');
    expect(screen.getByRole('heading', { name: 'What a scan tells you' })).toBeInTheDocument();
    await press('Create an account');
    expect(setShowLogin).toHaveBeenCalledWith('register');
  });

  test('a typed barcode is looked up without reloading the page', async () => {
    const { setManualBarcode, searchByBarcode } = open({ manualBarcode: '1234567' });
    await user.type(screen.getByLabelText('No camera? Type the barcode'), '8');
    expect(setManualBarcode).toHaveBeenCalledWith('12345678');
    await press('Look up');
    expect(searchByBarcode).toHaveBeenCalledTimes(1);
  });

  test('says that it is searching, and what went wrong', () => {
    open({ isLoading: true, error: 'Product not found' });
    expect(screen.getByRole('button', { name: 'Searching' })).toBeDisabled();
    expect(screen.getByLabelText('No camera? Type the barcode')).toHaveAccessibleDescription('Product not found');
    expect(screen.getByRole('alert')).toHaveTextContent('Product not found');
  });

  test('with no scans left it offers the plans instead of the scanner', async () => {
    const { setCurrentScreen } = open({ user: SAM, remainingScans: 0 });
    expect(screen.queryByRole('button', { name: 'Scan a product' })).toBeNull();
    expect(screen.getByLabelText('No camera? Type the barcode')).toBeDisabled();
    await press('See plans');
    expect(setCurrentScreen).toHaveBeenCalledWith('subscription');
  });

  test('shows how many scans are left', () => {
    open({ user: SAM, remainingScans: 3 });
    expect(screen.getByRole('meter', { name: 'Scans left this month' })).toHaveAttribute('aria-valuenow', '3');
    expect(screen.getByText('Nothing saved yet. Scan a product, then tap Save to keep it here.')).toBeInTheDocument();
  });

  test('an unlimited plan has no meter', () => {
    open({ user: { ...SAM, tier: 'premium' }, remainingScans: 'Unlimited' });
    expect(screen.getByText('Unlimited scans')).toBeInTheDocument();
    expect(screen.queryByRole('meter')).toBeNull();
  });

  test('shows the four newest saved products and leads to the rest', async () => {
    const { setScannedProduct, setCurrentScreen } = open({ savedProducts: products(5), compactView: true });
    const names = screen.getAllByRole('listitem').map((item) => item.textContent.match(/Product \d/)[0]);
    expect(names).toEqual(['Product 5', 'Product 4', 'Product 3', 'Product 2']);
    await press(/Product 5/);
    expect(setScannedProduct).toHaveBeenCalledWith(product(5));
    await press('See all 5');
    expect(setCurrentScreen).toHaveBeenCalledWith('saved');
  });
});

describe('SavedScreen', () => {
  const open = (props) => render(<SavedScreen savedProducts={products(3)} onOpen={vi.fn()} onScan={vi.fn()} user={null} {...props} />);
  const search = () => screen.getByLabelText('Search saved products');

  test('leads to the scanner while it is empty', async () => {
    const onScan = vi.fn();
    open({ savedProducts: [], onScan });
    await press('Scan a product');
    expect(onScan).toHaveBeenCalled();
    expect(screen.getByText('0 of 10')).toBeInTheDocument();
  });

  test('finds by name, brand or category, in any case', async () => {
    open({ savedProducts: [product(1, { name: 'Soap', category: 'Care' }), product(2, { rating: 4 }), { barcode: '9', name: 'Bare' }] });
    await user.type(search(), ' SOAP ');
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    await user.clear(search());
    await user.type(search(), 'brand 2');
    expect(screen.getByRole('listitem')).toHaveTextContent('4 out of 5 stars');
    await user.clear(search());
    await user.type(search(), 'nothing');
    expect(screen.getByText(/No saved product matches/)).toHaveTextContent('nothing');
  });

  test('an unlimited plan shows only the count', () => {
    open({ user: { ...SAM, tier: 'premium' } });
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.queryByText('Saved in this browser only.')).toBeNull();
  });
});

describe('ProfileScreen', () => {
  const open = (props) => {
    const setCurrentScreen = vi.fn();
    render(<ProfileScreen user={SAM} savedProducts={products(2)} setCurrentScreen={setCurrentScreen} {...props} />);
    return setCurrentScreen;
  };

  test('shows the person, the plan and what is used', async () => {
    const setCurrentScreen = open();
    expect(screen.getByText('Member since March 2026')).toBeInTheDocument();
    expect(screen.getByText('3 of 5')).toBeInTheDocument();
    expect(screen.getByRole('meter', { name: 'Saved products' })).toHaveAttribute('aria-valuenow', '2');
    await press(/^Plan/);
    await press('Settings');
    expect(setCurrentScreen.mock.calls).toEqual([['subscription'], ['settings']]);
  });

  test('an unlimited plan has no meters', () => {
    open({ user: { ...SAM, tier: 'premium' } });
    expect(screen.getByText('Unlimited')).toBeInTheDocument();
    expect(screen.queryByRole('meter')).toBeNull();
  });

  test('asks before logging out', async () => {
    open();
    await press('Log out');
    await press('Cancel');
    expect(auth.logout).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
    await press('Log out');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Log out' }));
    expect(auth.logout).toHaveBeenCalledTimes(1);
  });
});

describe('SettingsScreen', () => {
  const open = (props) => render(<SettingsScreen user={SAM} setCurrentScreen={vi.fn()} {...props} />);

  test('hands a changed switch to the app, and keeps the other settings', async () => {
    const updateSettings = vi.fn();
    open({ settings: DEFAULT_SETTINGS, updateSettings });
    await user.click(screen.getByRole('switch', { name: 'Dark mode' }));
    expect(updateSettings).toHaveBeenCalledWith({ ...DEFAULT_SETTINGS, display: { ...DEFAULT_SETTINGS.display, darkMode: true } });
  });

  test('stores the switch itself when nobody else does', async () => {
    open();
    await user.click(screen.getByRole('switch', { name: 'Show prices' }));
    expect(screen.getByRole('switch', { name: 'Show prices' })).toHaveAttribute('aria-checked', 'false');
    expect(loadSettings().display.showPrices).toBe(false);
  });

  test('goes back to the account, or home without one', async () => {
    const setCurrentScreen = vi.fn();
    const { rerender } = open({ setCurrentScreen });
    await press('Back to account');
    rerender(<SettingsScreen user={null} setCurrentScreen={setCurrentScreen} />);
    await press('Back to home');
    expect(setCurrentScreen.mock.calls).toEqual([['profile'], ['home']]);
  });

  test('opens the terms, the privacy policy and an email to support', async () => {
    const [onShowTerms, onShowPrivacy] = [vi.fn(), vi.fn()];
    const open_ = vi.spyOn(window, 'open').mockImplementation(() => null);
    open({ onShowTerms, onShowPrivacy });
    await press('Terms of Service');
    await press('Privacy Policy');
    await press('Help and support');
    expect(onShowTerms).toHaveBeenCalledTimes(1);
    expect(onShowPrivacy).toHaveBeenCalledTimes(1);
    expect(open_.mock.calls[0][0]).toMatch(/^mailto:support@/);
  });

  test('clears this app from the device after asking, and nothing of others', async () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    for (const key of ['tulipSettings', 'user', 'token', 'tulip_saved_products', 'rateLimit_scan', 'another-app']) localStorage.setItem(key, '{}');
    open();
    await press('Clear data on this device');
    await press('Cancel');
    expect(localStorage.getItem('token')).toBe('{}');
    await press('Clear data on this device');
    await press('Clear data');
    expect(Object.keys(localStorage)).toEqual(['another-app']);
    expect(reload).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});

describe('plans', () => {
  test('choosing one without an account asks to make one', async () => {
    const [onShowLogin, onUpgrade] = [vi.fn(), vi.fn()];
    render(<SubscriptionScreen onShowLogin={onShowLogin} onUpgrade={onUpgrade} />);
    await press('Upgrade to Basic');
    expect(onShowLogin).toHaveBeenCalledWith('register');
    expect(onUpgrade).not.toHaveBeenCalled();
  });

  test('an upgrade shows the price first, and "Not now" changes nothing', async () => {
    auth.user = SAM;
    const onUpgrade = vi.fn();
    render(<SubscriptionScreen onUpgrade={onUpgrade} />);
    await press('Upgrade to Premium');
    expect(screen.getByRole('dialog', { name: 'Upgrade to Premium?' })).toHaveTextContent('Premium is $9.99 a month.');
    await press('Not now');
    expect(onUpgrade).not.toHaveBeenCalled();
    await press('Upgrade to Premium');
    await press('Confirm');
    expect(onUpgrade).toHaveBeenCalledWith('premium');
  });

  test('going to a cheaper plan says what is lost, and until when the plan runs', async () => {
    auth.user = { ...SAM, tier: 'premium', subscriptionEndDate: '2026-04-15T12:00:00Z' };
    render(<SubscriptionScreen onUpgrade={vi.fn()} />);
    expect(screen.getByText(/Your Premium plan runs until/)).toHaveTextContent(new Date('2026-04-15T12:00:00Z').toLocaleDateString());
    await press('Switch to Basic');
    expect(screen.getByRole('dialog')).toHaveTextContent('You will lose the extra features of Premium right away.');
  });

  test('the dialog marks the plan of the person, or Free', async () => {
    const onUpgrade = vi.fn();
    const { rerender } = render(<UpgradeModal onClose={vi.fn()} onUpgrade={onUpgrade} />);
    const own = () => screen.getByText('Your plan').closest('li').querySelector('h3').textContent;
    expect(own()).toBe('Free');
    auth.user = { ...SAM, tier: 'basic' };
    rerender(<UpgradeModal onClose={vi.fn()} onUpgrade={onUpgrade} />);
    expect(own()).toBe('Basic');
    await press('Upgrade to Premium');
    expect(onUpgrade).toHaveBeenCalledWith('premium');
  });
});

test.each([
  ['Privacy Policy', PrivacyPolicy, /Open Food Facts/],
  ['Terms of Service', TermsOfService, /Disclaimer of Warranties/],
])('the %s can be read and closed with Escape', (name, Page, content) => {
  const onClose = vi.fn();
  render(<Page onClose={onClose} />);
  expect(screen.getByRole('dialog', { name })).toHaveTextContent(content);
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(onClose).toHaveBeenCalledTimes(1);
});
