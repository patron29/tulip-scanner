import React from 'react';
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

// The whole app, with the camera and the network replaced.
const camera = vi.hoisted(() => ({ found: null }));
vi.mock('../services/barcodeScanner', () => ({
  default: {
    getState: () => 'STOPPED',
    ensureStarted: async (_id, onFound) => { camera.found = onFound; },
    pause: () => {},
    resume: () => {},
    destroy: async () => {},
  },
}));

const SAM = { id: 'u1', email: 'sam@example.com', name: 'Sam', tier: 'free', scansRemaining: 5, scansThisMonth: 0, lastResetDate: new Date().toISOString() };
const saved = (count) => Array.from({ length: count }, (_, i) => ({ barcode: `1000000${i}`, name: `Saved ${i}`, brand: 'Shelf' }));
const signIn = (fields) => {
  localStorage.setItem('token', 't-1');
  localStorage.setItem('user', JSON.stringify({ ...SAM, ...fields }));
};

// Answers by the first part of the address that fits: { '/auth/login': [status, body] }
let answers;
beforeEach(() => {
  answers = {};
  vi.stubGlobal('fetch', vi.fn(async (url) => {
    const key = Object.keys(answers).find((part) => String(url).includes(part));
    const [status, body] = answers[key] || [404, { message: 'Not found' }];
    return { ok: status < 400, status, json: async () => body };
  }));
  for (const method of ['log', 'warn', 'error']) vi.spyOn(console, method).mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const setup = async (options) => {
  const user = userEvent.setup(options);
  render(<App />);
  await screen.findByRole('navigation', { name: 'Main' });
  const press = async (name, where = screen) => user.click(await where.findByRole('button', { name }));
  const tab = (name) => press(name, within(screen.getByRole('navigation', { name: 'Main' })));
  const lookUp = async (barcode) => {
    await user.type(await screen.findByLabelText('No camera? Type the barcode'), barcode);
    await press('Look up');
  };
  return { user, press, tab, lookUp };
};
const openFacts = (product) => [200, { status: 1, product }];
const scanned = (name, scansRemaining = 4) => [200, { data: { product: { barcode: '12345678', name, brand: 'Leaf' }, scansRemaining, scansThisMonth: 5 - scansRemaining } }];

describe('without an account', () => {
  test('look up, save, find it again after coming back', async () => {
    answers = { openfoodfacts: openFacts({ product_name: 'Green  Tea', brands: 'Leaf' }) };
    const { press, lookUp } = await setup();
    await lookUp('1234 5678');
    expect(await screen.findByRole('heading', { name: 'Green Tea' })).toBeInTheDocument();
    expect(document.title).toBe('Product Details · Tulip');
    expect(screen.getByRole('main')).toHaveFocus();
    await press('Save');
    expect(screen.getByText('Saved.')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('tulip_saved_products'))).toMatchObject([{ barcode: '12345678', name: 'Green Tea' }]);
  });

  test('saves ten products and explains the eleventh', async () => {
    localStorage.setItem('tulip_saved_products', JSON.stringify(saved(10)));
    answers = { openfoodfacts: openFacts({ product_name: 'Tea' }) };
    const { press, lookUp } = await setup();
    await lookUp('12345678');
    await press('Save');
    expect(await screen.findByText('You can save up to 10 products without an account.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'See plans' })).toBeNull();
    expect(JSON.parse(localStorage.getItem('tulip_saved_products'))).toHaveLength(10);
  });

  test('a barcode that is too short is refused without asking anyone, and moving on clears the message', async () => {
    const { lookUp, tab } = await setup();
    await lookUp('1234567');
    expect(await screen.findByRole('alert')).toHaveTextContent('at least 8 digits');
    expect(fetch).not.toHaveBeenCalled();
    await tab('Saved');
    await tab('Home');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('the camera leads to the product, or says what went wrong', async () => {
    const { tab, press } = await setup();
    await tab('Scan');
    await screen.findByText('Position barcode within frame');
    act(() => camera.found('12345678'));
    expect(await screen.findByRole('alert')).toHaveTextContent('don’t know this product');
    answers = { openfoodfacts: openFacts({ product_name: 'Tea' }) };
    await press('Scan Again');
    await screen.findByText('Position barcode within frame');
    act(() => camera.found('12345678'));
    expect(await screen.findByRole('heading', { name: 'Tea' })).toBeInTheDocument();
  });

  test('the eleventh scan in a minute has to wait', async () => {
    localStorage.setItem('rateLimit_scan', JSON.stringify({ attempts: Array(10).fill(Date.now()), blocked: false }));
    const { lookUp } = await setup();
    await lookUp('12345678');
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many scan attempts');
    expect(fetch).not.toHaveBeenCalled();
  });

  test('sign in from the header, and the account opens', async () => {
    answers = { '/auth/login': [200, { data: { token: 't-1', user: SAM } }] };
    const { user, press, tab } = await setup();
    await press('Sign in', within(screen.getByRole('banner')));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Email'), 'sam@example.com');
    await user.type(within(dialog).getByLabelText('Password'), 'x');
    await press('Sign in', within(dialog));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await tab('Account');
    expect(await screen.findByRole('heading', { name: 'Sam' })).toBeInTheDocument();
  });

  test('choosing a plan opens the form for a new account, which can be closed', async () => {
    const { press, tab } = await setup();
    await tab('Plans');
    await press('Upgrade to Basic');
    expect(await screen.findByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
    await press('Close dialog');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('with an account', () => {
  test('the count of the server wins', async () => {
    signIn();
    answers = { '/products/scan/': scanned('Tea', 1) };
    const { lookUp, press } = await setup();
    await lookUp('12345678');
    await press('Go back');
    expect(await screen.findByRole('meter')).toHaveAttribute('aria-valuenow', '1');
    expect(JSON.parse(localStorage.getItem('user')).scansRemaining).toBe(1);
  });

  test('when the server says the scans are used up, the app knows it too', async () => {
    signIn({ scansRemaining: 2 });
    answers = { '/products/scan/': [403, { message: 'No scans remaining. Please upgrade your plan.' }] };
    const { lookUp } = await setup();
    await lookUp('12345678');
    expect(await screen.findByRole('alert')).toHaveTextContent('No scans remaining');
    expect(screen.getByText('No scans left this month.')).toBeInTheDocument();
  });

  test('a full list offers the plans', async () => {
    signIn();
    localStorage.setItem('tulip_saved_products', JSON.stringify(saved(10)));
    answers = { '/products/scan/': scanned('Tea') };
    const { lookUp, press } = await setup();
    await lookUp('12345678');
    await press('Save');
    expect(await screen.findByText('Your plan saves up to 10 products.')).toBeInTheDocument();
    await press('See plans');
    expect(await screen.findByRole('dialog', { name: 'Choose a plan' })).toBeInTheDocument();
    await press('Close plans');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test.each([
    ['is refused', [402, { message: 'Paid plans are not available yet.' }], 'Your plan was not changed. Paid plans are not available yet.'],
    ['works', [200, { data: { user: { ...SAM, tier: 'premium', scansRemaining: 'unlimited' } } }], 'You are now on the Premium plan.'],
  ])('says so when an upgrade %s', async (_case, answer, message) => {
    signIn();
    answers = { '/auth/upgrade': answer };
    const { press, tab } = await setup();
    await tab('Plans');
    await press('Upgrade to Premium');
    await press('Confirm');
    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  test('logging out goes home and leaves nothing for the next person', async () => {
    signIn();
    localStorage.setItem('tulip_saved_products', JSON.stringify(saved(2)));
    const { press, tab } = await setup();
    await tab('Account');
    await press('Log out');
    await press('Log out', within(await screen.findByRole('dialog')));
    expect(await screen.findByRole('button', { name: 'Create an account' })).toBeInTheDocument();
    expect(screen.queryByText('Saved 1')).toBeNull();
    expect(localStorage.getItem('tulip_saved_products')).toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
  });

  test('settings: dark mode is kept, and the legal pages open one at a time', async () => {
    signIn();
    const { user, press, tab } = await setup();
    await tab('Account');
    await press('Settings');
    await user.click(await screen.findByRole('switch', { name: 'Dark mode' }));
    expect(JSON.parse(localStorage.getItem('tulipSettings')).display.darkMode).toBe(true);
    for (const name of ['Terms of Service', 'Privacy Policy']) {
      await press(name);
      expect(await screen.findByRole('dialog', { name })).toBeInTheDocument();
      await press(`Close ${name}`);
      expect(screen.queryByRole('dialog')).toBeNull();
    }
    await press('Back to account');
    expect(await screen.findByRole('heading', { name: 'Account' })).toBeInTheDocument();
  });

  test('other parts of the page can open a screen or the plans', async () => {
    signIn();
    await setup();
    act(() => window.tulipNavigate('saved'));
    expect(await screen.findByRole('heading', { name: 'Saved' })).toBeInTheDocument();
    act(() => window.tulipShowUpgrade());
    expect(await screen.findByRole('dialog', { name: 'Choose a plan' })).toBeInTheDocument();
    act(() => window.tulipNavigate('no-such-screen'));
    expect(await screen.findByRole('heading', { name: /Know what you/ })).toBeInTheDocument();
    expect(document.title).toBe('Home · Tulip');
  });

  test('an empty list of saved products leads to the scanner', async () => {
    signIn();
    const { press, tab } = await setup();
    await tab('Saved');
    await press('Scan a product', within(screen.getByRole('main')));
    expect(document.title).toBe('Scan a Product · Tulip');
  });
});

describe('sample prices and coupons', () => {
  const fake = { shouldAdvanceTime: true, advanceTimeDelta: 100 };

  test('the free plan compares three shops', async () => {
    vi.useFakeTimers(fake);
    signIn();
    answers = { '/products/scan/': scanned('Tea') };
    const { lookUp, press } = await setup({ advanceTimers: vi.advanceTimersByTime });
    await lookUp('12345678');
    await press('Check 3 shops');
    await act(() => vi.advanceTimersByTimeAsync(1500));
    const section = screen.getByRole('heading', { name: 'Compare prices' }).closest('section');
    expect(within(section).getAllByRole('listitem')).toHaveLength(3);
  });

  test('a paid plan compares every shop at once, finds coupons, and starts fresh with the next product', async () => {
    vi.useFakeTimers(fake);
    signIn({ tier: 'basic', scansRemaining: 90 });
    localStorage.setItem('tulip_saved_products', JSON.stringify(saved(1)));
    answers = { '/products/scan/': scanned('Tea', 89) };
    const { lookUp, press } = await setup({ advanceTimers: vi.advanceTimersByTime });
    await lookUp('12345678');
    await screen.findByRole('heading', { name: 'Tea' });
    await act(() => vi.advanceTimersByTimeAsync(1500));
    const buttons = screen.getAllByRole('button', { name: 'Find coupons' });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[0]);
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(screen.getByRole('heading', { name: 'Coupons' })).toBeInTheDocument();

    await press('Go back');
    await press(/Saved 0/);
    expect(await screen.findByRole('heading', { name: 'Saved 0' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Coupons' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Check all shops' })).toBeInTheDocument();
  });
});

describe('pulling down', () => {
  const pullDown = () => {
    const area = screen.getByRole('main').firstChild.children[1];
    fireEvent.touchStart(area, { touches: [{ clientY: 100 }] });
    fireEvent.touchMove(area, { touches: [{ clientY: 400 }] });
    fireEvent.touchEnd(area);
  };

  test('brings products that another tab saved', async () => {
    await setup();
    localStorage.setItem('tulip_saved_products', JSON.stringify(saved(1)));
    pullDown();
    expect(await screen.findByRole('button', { name: /Saved 0/ })).toBeInTheDocument();
  });

  test('keeps what is shown when the storage is broken, also with an account', async () => {
    signIn();
    localStorage.setItem('tulip_saved_products', JSON.stringify(saved(1)));
    await setup();
    await screen.findByRole('button', { name: /Saved 0/ });
    localStorage.setItem('tulip_saved_products', '{broken');
    pullDown();
    await screen.findByText('Refreshing content');
    await waitFor(() => expect(screen.queryByText('Refreshing content')).toBeNull(), { timeout: 3000 });
    expect(screen.getByRole('button', { name: /Saved 0/ })).toBeInTheDocument();
  });
});

test('saving goes on in memory when the storage is full', async () => {
  answers = { openfoodfacts: openFacts({ product_name: 'Tea' }) };
  const { lookUp, press } = await setup();
  await lookUp('12345678');
  await screen.findByRole('button', { name: 'Save' });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
  await press('Save');
  expect(await screen.findByRole('button', { name: 'Saved', pressed: true })).toBeInTheDocument();
});
