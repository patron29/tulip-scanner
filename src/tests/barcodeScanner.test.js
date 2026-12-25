import { describe, test, expect, vi, beforeEach } from 'vitest';

// Controllable mock of html5-qrcode so lifecycle races can be exercised.
const mockInstances = [];

vi.mock('html5-qrcode', () => {
  class MockHtml5Qrcode {
    constructor(elementId, settings) {
      this.settings = settings;
      if (!document.getElementById(elementId)) {
        throw new Error(`HTML Element with id=${elementId} not found`);
      }
      this.elementId = elementId;
      this.startCalls = 0;
      this.stopCalls = 0;
      this.resolveStart = null;
      this.start = vi.fn(() => {
        this.startCalls += 1;
        return new Promise((resolve) => {
          this.resolveStart = resolve;
        });
      });
      this.stop = vi.fn(async () => {
        this.stopCalls += 1;
      });
      this.clear = vi.fn();
      this.pause = vi.fn();
      this.resume = vi.fn();
      mockInstances.push(this);
    }

    static async getCameras() {
      return [{ id: 'cam-1', label: 'Back Camera' }];
    }
  }
  return { Html5Qrcode: MockHtml5Qrcode };
});

// Import AFTER the mock so the singleton binds to the mock class
const { default: barcodeScanner } = await import('../services/barcodeScanner');

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('barcodeScanner lifecycle', () => {
  beforeEach(async () => {
    mockInstances.length = 0;
    document.body.innerHTML = '<div id="barcode-scanner-container"></div>';
    // Reset singleton state from any previous test
    await barcodeScanner.destroy();
  });

  test('init throws a clear error when the container is missing', async () => {
    document.body.innerHTML = '';
    await expect(barcodeScanner.init('barcode-scanner-container')).rejects.toThrow(/not in the DOM/);
  });

  test('reads shop barcodes only, so a QR code never becomes a product number', async () => {
    await barcodeScanner.init('barcode-scanner-container');
    // html5-qrcode: 8 ITF, 9 EAN-13, 10 EAN-8, 14 UPC-A, 15 UPC-E
    expect(mockInstances.at(-1).settings.formatsToSupport).toEqual([8, 9, 10, 14, 15]);
  });

  test('starts scanning when the container exists', async () => {
    await barcodeScanner.init('barcode-scanner-container');
    const startPromise = barcodeScanner.startScanningWithBackCamera(() => {}, () => {});
    const instance = mockInstances.at(-1);
    instance.resolveStart();
    await startPromise;
    expect(barcodeScanner.getState()).toBe('SCANNING');
  });

  test('destroy during an in-flight start stops the orphaned camera', async () => {
    await barcodeScanner.init('barcode-scanner-container');
    const instance = mockInstances.at(-1);

    // Start, but don't let the camera finish starting yet
    const startPromise = barcodeScanner.startScanningWithBackCamera(() => {}, () => {});
    expect(instance.startCalls).toBe(1);

    // Unmount happens: destroy runs while start is pending
    const destroyPromise = barcodeScanner.destroy();

    // Camera finally finishes starting after the destroy
    instance.resolveStart();
    await startPromise;
    await destroyPromise;
    await flush();

    // The orphaned camera stream must have been stopped
    expect(instance.stop).toHaveBeenCalled();
    expect(barcodeScanner.getState()).toBe('NOT_INITIALIZED');
  });

  test('stopScanning is a no-op when nothing is running', async () => {
    await expect(barcodeScanner.stopScanning()).resolves.toBeUndefined();
  });

  test('ensureStarted after a mid-start destroy re-initializes cleanly (StrictMode remount)', async () => {
    await barcodeScanner.init('barcode-scanner-container');
    const first = mockInstances.at(-1);

    // Mount 1 starts, then unmounts while the camera is still starting
    const startPromise = barcodeScanner.startScanningWithBackCamera(() => {}, () => {});
    const destroyPromise = barcodeScanner.destroy();

    // Mount 2 (StrictMode remount) begins before teardown finishes
    const ensurePromise = barcodeScanner.ensureStarted('barcode-scanner-container', () => {}, () => {});

    first.resolveStart();
    await startPromise;
    await destroyPromise;
    await flush();

    // A fresh scanner instance must exist and be startable
    const second = mockInstances.at(-1);
    expect(second).not.toBe(first);
    expect(first.stop).toHaveBeenCalled();

    second.resolveStart();
    await ensurePromise;
    expect(barcodeScanner.getState()).toBe('SCANNING');
  });
});
