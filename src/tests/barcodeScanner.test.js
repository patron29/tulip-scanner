import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';

// Controllable mock of html5-qrcode so lifecycle races can be exercised.
const mockInstances = [];
let cameras;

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
      return cameras();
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
    cameras = () => [{ id: 'cam-1', label: 'Back Camera' }];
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

describe('barcodeScanner in use', () => {
  const ID = 'barcode-scanner-container';
  let instance;

  beforeEach(async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    cameras = () => [{ id: 'cam-1', label: 'Back Camera' }];
    document.body.innerHTML = `<div id="${ID}"></div>`;
    await barcodeScanner.destroy();
    await barcodeScanner.init(ID);
    instance = mockInstances.at(-1);
  });
  afterEach(() => vi.restoreAllMocks());

  const start = async (onBarcode, onError) => {
    const starting = barcodeScanner.startScanningWithBackCamera(onBarcode, onError);
    instance.resolveStart();
    await starting;
  };

  test('hands over the barcode once and turns the camera off', async () => {
    const onBarcode = vi.fn();
    await start(onBarcode);
    const [camera, , found, nothingFound] = instance.start.mock.calls[0];
    expect(camera).toEqual({ facingMode: 'environment' });

    nothingFound();
    expect(onBarcode).not.toHaveBeenCalled();
    found('12345678', { format: 'EAN_8' });
    expect(onBarcode).toHaveBeenCalledWith('12345678', { format: 'EAN_8' });
    await flush();
    expect(instance.stop).toHaveBeenCalledTimes(1);
    expect(barcodeScanner.isActive()).toBe(false);
    expect(barcodeScanner.getState()).toBe('STOPPED');
  });

  test('starting twice opens the camera once', async () => {
    await start();
    await barcodeScanner.startScanningWithBackCamera();
    expect(instance.start).toHaveBeenCalledTimes(1);
  });

  test('a refused camera is reported and can be tried again', async () => {
    const refused = new DOMException('Permission denied', 'NotAllowedError');
    instance.start.mockRejectedValueOnce(refused);
    const onError = vi.fn();
    await expect(barcodeScanner.ensureStarted(ID, () => {}, onError)).rejects.toBe(refused);
    expect(onError).toHaveBeenCalledWith(refused);
    expect(barcodeScanner.isActive()).toBe(false);

    await start();
    expect(barcodeScanner.isActive()).toBe(true);
  });

  test('leaving while a camera fails to start ends cleanly', async () => {
    let fail;
    instance.start.mockReturnValueOnce(new Promise((_resolve, reject) => { fail = reject; }));
    const starting = expect(barcodeScanner.startScanningWithBackCamera()).rejects.toThrow('busy');
    const leaving = barcodeScanner.destroy();
    fail(new Error('busy'));
    await starting;
    await leaving;
    expect(barcodeScanner.getState()).toBe('NOT_INITIALIZED');
  });

  test('pauses and resumes only when that makes sense', async () => {
    barcodeScanner.pause();
    barcodeScanner.resume();
    expect(instance.pause).not.toHaveBeenCalled();
    expect(instance.resume).not.toHaveBeenCalled();

    await start();
    barcodeScanner.pause();
    barcodeScanner.pause();
    expect(instance.pause).toHaveBeenCalledTimes(1);
    expect(barcodeScanner.getState()).toBe('PAUSED');
    barcodeScanner.resume();
    expect(barcodeScanner.getState()).toBe('SCANNING');
  });

  test('a camera that refuses to pause, resume, stop or clear never breaks the screen', async () => {
    const broken = () => { throw new Error('broken'); };
    await start();
    instance.pause.mockImplementationOnce(broken);
    barcodeScanner.pause();
    expect(barcodeScanner.getState()).toBe('SCANNING');

    barcodeScanner.pause();
    instance.resume.mockImplementationOnce(broken);
    barcodeScanner.resume();
    expect(barcodeScanner.getState()).toBe('PAUSED');

    instance.stop.mockRejectedValueOnce(new Error('broken'));
    instance.clear.mockImplementationOnce(broken);
    await barcodeScanner.destroy();
    expect(barcodeScanner.getState()).toBe('NOT_INITIALIZED');
  });

  test.each([
    [[{ id: 'front', label: 'Front' }, { id: 'rear', label: 'Rear camera' }], 'rear'],
    [[{ id: 'only', label: '' }], 'only'],
  ])('picks the camera at the back when there is one', async (devices, expected) => {
    cameras = () => devices;
    const starting = barcodeScanner.startScanning(() => {}, () => {});
    await flush();
    instance.resolveStart();
    await starting;
    expect(instance.start.mock.calls[0][0]).toBe(expected);
  });

  test.each([
    ['has none', () => []],
    ['does not say which it has', () => { throw new Error('blocked'); }],
  ])('says there is no camera when the device %s', async (_case, devices) => {
    cameras = devices;
    const onError = vi.fn();
    await expect(barcodeScanner.startScanning(() => {}, onError)).rejects.toThrow('No cameras found');
    expect(onError).toHaveBeenCalledTimes(1);
  });

  test('cannot start before it was set up', async () => {
    await barcodeScanner.destroy();
    const onError = vi.fn();
    await expect(barcodeScanner.startScanningWithBackCamera(() => {}, onError)).rejects.toThrow('not initialized');
    expect(onError).toHaveBeenCalledTimes(1);
  });
});
