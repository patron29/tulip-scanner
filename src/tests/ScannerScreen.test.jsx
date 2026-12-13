import React from 'react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';

// Deferred-start mock: the camera "start" only settles when we say so, letting
// us assert on the DOM in the loading state.
let resolveStart;
vi.mock('../services/barcodeScanner', () => ({
  default: {
    getState: vi.fn(() => 'NOT_INITIALIZED'),
    init: vi.fn(async () => true),
    ensureStarted: vi.fn(
      () => new Promise((resolve) => { resolveStart = resolve; })
    ),
    startScanningWithBackCamera: vi.fn(
      () => new Promise((resolve) => { resolveStart = resolve; })
    ),
    startScanning: vi.fn(),
    stopScanning: vi.fn(async () => {}),
    pause: vi.fn(),
    resume: vi.fn(),
    destroy: vi.fn(async () => {}),
    isActive: vi.fn(() => false),
  },
}));

const { default: barcodeScanner } = await import('../services/barcodeScanner');
const { default: ScannerScreen } = await import('../components/ScannerScreen');

describe('ScannerScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resolveStart = undefined;
  });

  test('renders the scanner container during the loading state (regression: html5-qrcode needs it in the DOM before start resolves)', async () => {
    const { container } = render(
      <ScannerScreen setCurrentScreen={vi.fn()} isScanning={false} onBarcodeDetected={vi.fn()} />
    );

    // Camera has NOT finished starting: loading UI is up (text also appears
    // in the sr-only live region, so match all)
    expect(screen.getAllByText(/initializing camera/i).length).toBeGreaterThan(0);
    // ...and the container html5-qrcode mounts into must already exist
    expect(container.querySelector('#barcode-scanner-container')).not.toBeNull();

    await waitFor(() => {
      expect(barcodeScanner.ensureStarted).toHaveBeenCalledWith(
        'barcode-scanner-container',
        expect.any(Function),
        expect.any(Function)
      );
    });
  });

  test('shows the scan overlay once the camera starts', async () => {
    render(
      <ScannerScreen setCurrentScreen={vi.fn()} isScanning={false} onBarcodeDetected={vi.fn()} />
    );

    // Wait for the async start to be issued, then let the camera come up
    await waitFor(() => expect(resolveStart).toBeDefined());
    await act(async () => {
      resolveStart();
    });

    await waitFor(() => {
      expect(screen.getByText(/position barcode within frame/i)).toBeInTheDocument();
    });
  });

  test('shows the scan error overlay with a retry button when a scan fails', async () => {
    const onClearScanError = vi.fn();
    render(
      <ScannerScreen
        setCurrentScreen={vi.fn()}
        isScanning={false}
        onBarcodeDetected={vi.fn()}
        scanError="Product not found"
        onClearScanError={onClearScanError}
      />
    );

    await waitFor(() => expect(resolveStart).toBeDefined());
    await act(async () => {
      resolveStart();
    });

    expect(await screen.findByText('Scan Failed')).toBeInTheDocument();

    act(() => {
      screen.getByRole('button', { name: /scan again/i }).click();
    });
    await waitFor(() => expect(onClearScanError).toHaveBeenCalled());
  });

  test('destroys the scanner on unmount', async () => {
    const { unmount } = render(
      <ScannerScreen setCurrentScreen={vi.fn()} isScanning={false} onBarcodeDetected={vi.fn()} />
    );
    unmount();
    expect(barcodeScanner.destroy).toHaveBeenCalled();
  });
});
