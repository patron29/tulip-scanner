import React from 'react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';

const auth = { user: null };
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => ({ ...auth, logout: vi.fn(), checkScanLimit: () => true, updateUser: vi.fn(), upgradeTier: vi.fn() }) }));
vi.mock('../services/barcodeScanner', () => ({
  default: {
    getState: vi.fn(() => 'STOPPED'),
    ensureStarted: vi.fn(() => Promise.reject(new Error('Camera permission denied'))),
    stopScanning: vi.fn(async () => {}),
    pause: vi.fn(),
    resume: vi.fn(),
    destroy: vi.fn(async () => {}),
    isActive: vi.fn(() => false),
  },
}));

const { default: AppContent } = await import('../components/AppContent');
const { default: ScannerScreen } = await import('../components/ScannerScreen');
const { default: PlanList } = await import('../components/PlanList');
const { default: PriceHistoryChart } = await import('../components/PriceHistoryChart');

const JAM = { barcode: '3017620422003', name: 'Plum Jam', brand: 'Orchard', category: 'Food' };

const Shell = ({ onShowLogin = () => {} }) => {
  const [currentScreen, setCurrentScreen] = React.useState('home');
  return (
    <AppContent
      onShowLogin={onShowLogin}
      currentScreen={currentScreen}
      setCurrentScreen={setCurrentScreen}
      showUpgrade={false}
      setShowUpgrade={() => {}}
    />
  );
};

const tab = (name) => within(screen.getByRole('navigation', { name: 'Main' })).getByRole('button', { name });

describe('navigation', () => {
  beforeEach(() => {
    auth.user = null;
  });

  test('signed out, the scanner opens and only Account asks to sign in', () => {
    const onShowLogin = vi.fn();
    render(<Shell onShowLogin={onShowLogin} />);
    fireEvent.click(tab('Account'));
    expect(onShowLogin).toHaveBeenCalledWith('login');
    expect(tab('Home')).toHaveAttribute('aria-current', 'page');
    fireEvent.click(tab('Scan'));
    expect(onShowLogin).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull(); // the scanner fills the screen
  });

  test('signed out, plans can be read without an account', async () => {
    const onShowLogin = vi.fn();
    render(<Shell onShowLogin={onShowLogin} />);
    fireEvent.click(tab('Plans'));
    expect(await screen.findByRole('heading', { name: 'Plans' })).toBeInTheDocument();
    expect(onShowLogin).not.toHaveBeenCalled();
    expect(document.title).toMatch(/plan|subscription/i);
  });
});

describe('saved products', () => {
  beforeEach(() => {
    auth.user = { id: '1', name: 'Sam', email: 'sam@example.com', tier: 'free', scansRemaining: 5, scansThisMonth: 0, joinDate: '2026-03-02' };
    localStorage.setItem('tulip_saved_products', JSON.stringify([JAM]));
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ success: true, data: {} }) })));
  });

  test('Saved removes the product, and Undo puts it back', async () => {
    render(<Shell />);
    fireEvent.click(tab('Saved'));
    fireEvent.click(await screen.findByRole('button', { name: /plum jam/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Saved', pressed: true }));
    expect(localStorage.getItem('tulip_saved_products')).toBeNull();
    expect(screen.getByRole('button', { name: 'Save', pressed: false })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(JSON.parse(localStorage.getItem('tulip_saved_products'))).toEqual([JAM]);
  });

  test('Back from a product returns to the list it was opened from', async () => {
    render(<Shell />);
    fireEvent.click(tab('Saved'));
    fireEvent.click(await screen.findByRole('button', { name: /plum jam/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Go back' }));
    expect(await screen.findByLabelText('Search saved products')).toBeInTheDocument();
  });
});

test('with no scans left, the scanner says so instead of showing a stopped camera', async () => {
  auth.user = { id: '1', name: 'Sam', email: 'sam@example.com', tier: 'free', scansRemaining: 0, scansThisMonth: 5 };
  render(<Shell />);
  fireEvent.click(tab('Scan'));
  fireEvent.click(await screen.findByRole('button', { name: 'Type the barcode' }));
  fireEvent.change(screen.getByLabelText('Type the barcode'), { target: { value: JAM.barcode } });
  fireEvent.click(screen.getByRole('button', { name: 'Look up' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('You have no scans left this month.');
  expect(screen.getByRole('button', { name: 'Scan Again' })).toBeInTheDocument();
});

test('a barcode can be typed when the camera does not start', async () => {
  const onBarcodeDetected = vi.fn();
  render(<ScannerScreen setCurrentScreen={vi.fn()} isScanning={false} onBarcodeDetected={onBarcodeDetected} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Type the barcode' }));
  fireEvent.change(screen.getByLabelText('Type the barcode'), { target: { value: JAM.barcode } });
  fireEvent.click(screen.getByRole('button', { name: 'Look up' }));
  expect(onBarcodeDetected.mock.calls[0][0]).toBe(JAM.barcode);
});

test('a plan that is not on sale has no button to buy it', () => {
  render(<PlanList currentTier="free" onChoose={vi.fn()} onSale={false} />);
  expect(screen.getAllByText('Not on sale yet')).toHaveLength(2);
  expect(screen.queryByRole('button')).toBeNull();
});

test('sample price history keeps its numbers when the screen redraws', () => {
  const { container, rerender } = render(<PriceHistoryChart productName="Plum Jam" />);
  const before = container.textContent;
  rerender(<PriceHistoryChart productName="Plum Jam" />);
  expect(container.textContent).toBe(before);
});
