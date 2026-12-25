// src/services/barcodeScanner.js
// Cross-browser barcode scanning using html5-qrcode

import { Html5Qrcode } from 'html5-qrcode';
import { scannerConfig } from '../utils/config';
import { logger } from '../utils/logger';

class BarcodeScanner {
  constructor() {
    this.scanner = null;
    this.isScanning = false;
    this.containerId = 'barcode-scanner-container';
    this.isPaused = false;
    // Pending start() call, awaited by stop/destroy so a teardown during an
    // in-flight camera start cannot leave the camera streaming.
    this.startPromise = null;
    // Pending destroy() call, awaited by ensureStarted so a mount that races a
    // previous unmount's teardown (e.g. React StrictMode) starts cleanly.
    this.teardownPromise = null;
    // Incremented on every destroy(); an in-flight start compares its captured
    // value after awaiting and shuts the camera down if a destroy ran meanwhile.
    this.generation = 0;
  }

  // One-call entry point for the scanner screen: waits out any in-flight
  // teardown, initializes if needed, and starts the back camera.
  async ensureStarted(containerId, onBarcodeDetected, onError) {
    if (this.teardownPromise) {
      try {
        await this.teardownPromise;
      } catch {
        // teardown errors are already logged
      }
    }

    if (!this.scanner) {
      await this.init(containerId);
    }

    return this.startScanningWithBackCamera(onBarcodeDetected, onError);
  }

  // Initialize the scanner. The container element MUST be in the DOM —
  // Html5Qrcode's constructor throws if the id can't be found.
  async init(containerId = 'barcode-scanner-container') {
    this.containerId = containerId;

    if (!document.getElementById(containerId)) {
      const error = new Error(
        `Scanner container element #${containerId} is not in the DOM`
      );
      logger.error(error.message);
      throw error;
    }

    try {
      // The formats only count here; start() ignores them.
      this.scanner = new Html5Qrcode(this.containerId, {
        formatsToSupport: scannerConfig.supportedFormats,
        verbose: false
      });
      logger.log('Scanner initialized');
      return true;
    } catch (error) {
      logger.error('Error initializing scanner:', error);
      throw error;
    }
  }

  // Get available cameras
  async getCameras() {
    try {
      const devices = await Html5Qrcode.getCameras();
      return devices;
    } catch (error) {
      logger.error('Error getting cameras:', error);
      return [];
    }
  }

  // Shared start implementation. `cameraSelector` is either a camera id
  // string or a constraints object like { facingMode: 'environment' }.
  async _start(cameraSelector, config, onBarcodeDetected, onError) {
    if (this.isScanning || this.startPromise) {
      logger.log('Scanner already running or starting');
      return;
    }

    if (!this.scanner) {
      const error = new Error('Scanner not initialized. Call init() first.');
      logger.error(error.message);
      if (onError) onError(error);
      throw error;
    }

    const scanner = this.scanner;
    const startGeneration = this.generation;

    const startPromise = scanner.start(
      cameraSelector,
      config,
      (decodedText, decodedResult) => {
        logger.log('Barcode detected:', decodedText);

        // Stop scanning after successful detection (single-shot scan)
        this.stopScanning().catch(err => {
          logger.error('Error stopping scanner:', err);
        });

        if (onBarcodeDetected) {
          onBarcodeDetected(decodedText, decodedResult);
        }
      },
      () => {
        // Fires on every frame without a barcode - silently ignore
      }
    );
    this.startPromise = startPromise;

    try {
      await startPromise;

      // A destroy() ran while the camera was starting (e.g. the scanner screen
      // unmounted). The camera is now streaming with no owner — shut it down.
      if (this.generation !== startGeneration) {
        logger.log('Scanner was destroyed during start; stopping camera');
        try {
          await scanner.stop();
        } catch (stopErr) {
          logger.error('Error stopping orphaned scanner:', stopErr);
        }
        return;
      }

      this.isScanning = true;
      logger.log('Scanner started successfully');
    } catch (error) {
      logger.error('Error starting scanner:', error);
      this.isScanning = false;

      if (onError) {
        onError(error);
      }

      throw error;
    } finally {
      this.startPromise = null;
    }
  }

  // Start scanning with an explicit camera (prefers back camera when present)
  async startScanning(onBarcodeDetected, onError) {
    const cameras = await this.getCameras();

    if (cameras.length === 0) {
      const error = new Error('No cameras found on device');
      logger.error(error.message);
      if (onError) onError(error);
      throw error;
    }

    // Prefer back camera on mobile devices
    const backCamera = cameras.find(camera =>
      camera.label.toLowerCase().includes('back') ||
      camera.label.toLowerCase().includes('rear') ||
      camera.label.toLowerCase().includes('environment')
    );

    const cameraId = backCamera ? backCamera.id : cameras[0].id;

    return this._start(
      cameraId,
      {
        fps: scannerConfig.fps,
        qrbox: {
          width: scannerConfig.qrboxWidth,
          height: scannerConfig.qrboxHeight
        },
        aspectRatio: scannerConfig.aspectRatio
      },
      onBarcodeDetected,
      onError
    );
  }

  // Start scanning with the environment-facing (back) camera
  async startScanningWithBackCamera(onBarcodeDetected, onError) {
    return this._start(
      { facingMode: 'environment' },
      {
        fps: scannerConfig.fps,
        qrbox: {
          width: scannerConfig.qrboxWidth,
          height: scannerConfig.qrboxHeight
        },
        aspectRatio: scannerConfig.aspectRatio
      },
      onBarcodeDetected,
      onError
    );
  }

  // Stop scanning
  async stopScanning() {
    // Wait for any in-flight start to settle so we never call stop() on a
    // scanner that is mid-transition.
    if (this.startPromise) {
      try {
        await this.startPromise;
      } catch {
        // start failed; nothing is running
      }
    }

    if (!this.isScanning || !this.scanner) {
      return;
    }

    try {
      await this.scanner.stop();
      logger.log('Scanner stopped');
    } catch (error) {
      logger.error('Error stopping scanner:', error);
      // Don't throw, just log the error
    } finally {
      this.isScanning = false;
      this.isPaused = false;
    }
  }

  // Pause scanning (keeps camera on)
  pause() {
    if (this.scanner && this.isScanning && !this.isPaused) {
      try {
        this.scanner.pause();
        this.isPaused = true;
        logger.log('Scanner paused');
      } catch (error) {
        logger.error('Error pausing scanner:', error);
      }
    }
  }

  // Resume scanning
  resume() {
    if (this.scanner && this.isScanning && this.isPaused) {
      try {
        this.scanner.resume();
        this.isPaused = false;
        logger.log('Scanner resumed');
      } catch (error) {
        logger.error('Error resuming scanner:', error);
      }
    }
  }

  // Clean up resources
  async destroy() {
    const teardown = (async () => {
      // Invalidate any in-flight start; it will stop the camera itself when
      // the start settles (see _start).
      this.generation += 1;

      await this.stopScanning();

      if (this.scanner) {
        try {
          this.scanner.clear();
          logger.log('Scanner cleared');
        } catch (error) {
          logger.error('Error clearing scanner:', error);
          // Ignore cleanup errors
        }
        this.scanner = null;
      }
    })();

    this.teardownPromise = teardown;
    try {
      await teardown;
    } finally {
      if (this.teardownPromise === teardown) {
        this.teardownPromise = null;
      }
    }
  }

  // Check if scanner is currently active
  isActive() {
    return this.isScanning;
  }

  // Get scanner state
  getState() {
    if (!this.scanner) return 'NOT_INITIALIZED';
    if (this.isPaused) return 'PAUSED';
    if (this.isScanning) return 'SCANNING';
    return 'STOPPED';
  }
}

// Export singleton instance
const barcodeScanner = new BarcodeScanner();
export default barcodeScanner;
