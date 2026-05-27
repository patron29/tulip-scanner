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
  }

  // Initialize the scanner
  async init(containerId = 'barcode-scanner-container') {
    this.containerId = containerId;

    try {
      // Create scanner instance
      this.scanner = new Html5Qrcode(this.containerId);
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

  // Start scanning
  async startScanning(onBarcodeDetected, onError) {
    if (this.isScanning) {
      logger.log('Scanner already running');
      return;
    }

    if (!this.scanner) {
      const error = new Error('Scanner not initialized. Call init() first.');
      logger.error(error.message);
      if (onError) onError(error);
      throw error;
    }

    try {
      const cameras = await this.getCameras();

      if (cameras.length === 0) {
        throw new Error('No cameras found on device');
      }

      // Prefer back camera on mobile devices
      const backCamera = cameras.find(camera =>
        camera.label.toLowerCase().includes('back') ||
        camera.label.toLowerCase().includes('rear') ||
        camera.label.toLowerCase().includes('environment')
      );

      const cameraId = backCamera ? backCamera.id : cameras[0].id;

      const config = {
        fps: scannerConfig.fps,
        qrbox: {
          width: scannerConfig.qrboxWidth,
          height: scannerConfig.qrboxHeight
        },
        aspectRatio: scannerConfig.aspectRatio,
        formatsToSupport: scannerConfig.supportedFormats
      };

      await this.scanner.start(
        cameraId,
        config,
        (decodedText, decodedResult) => {
          logger.log('Barcode detected:', decodedText);

          // Stop scanning after successful detection
          this.stopScanning().catch(err => {
            logger.error('Error stopping scanner:', err);
          });

          // Call the callback with the barcode
          if (onBarcodeDetected) {
            onBarcodeDetected(decodedText, decodedResult);
          }
        },
        () => {
          // Continuous scanning feedback - silently ignore
          // This fires on every frame without a barcode detected
        }
      );

      this.isScanning = true;
      logger.log('Scanner started successfully');

    } catch (error) {
      logger.error('Error starting scanner:', error);
      this.isScanning = false;

      if (onError) {
        onError(error);
      }

      throw error;
    }
  }

  // Start scanning with environment facing camera (back camera)
  async startScanningWithBackCamera(onBarcodeDetected, onError) {
    if (this.isScanning) {
      logger.log('Scanner already running');
      return;
    }

    if (!this.scanner) {
      const error = new Error('Scanner not initialized. Call init() first.');
      logger.error(error.message);
      if (onError) onError(error);
      throw error;
    }

    try {
      const config = {
        fps: scannerConfig.fps,
        qrbox: {
          width: scannerConfig.qrboxWidth,
          height: scannerConfig.qrboxHeight
        },
        aspectRatio: scannerConfig.aspectRatio
      };

      await this.scanner.start(
        { facingMode: 'environment' },
        config,
        (decodedText, decodedResult) => {
          logger.log('Barcode detected:', decodedText);
          this.stopScanning().catch(err => {
            logger.error('Error stopping scanner:', err);
          });

          if (onBarcodeDetected) {
            onBarcodeDetected(decodedText, decodedResult);
          }
        },
        () => {
          // Continuous scanning feedback - silently ignore
        }
      );

      this.isScanning = true;
      logger.log('Scanner started with back camera');

    } catch (error) {
      logger.error('Error starting scanner:', error);
      this.isScanning = false;

      if (onError) {
        onError(error);
      }

      throw error;
    }
  }

  // Stop scanning
  async stopScanning() {
    if (!this.isScanning || !this.scanner) {
      return;
    }

    try {
      await this.scanner.stop();
      this.isScanning = false;
      this.isPaused = false;
      logger.log('Scanner stopped');
    } catch (error) {
      logger.error('Error stopping scanner:', error);
      // Don't throw, just log the error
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
    await this.stopScanning();

    if (this.scanner) {
      try {
        await this.scanner.clear();
        logger.log('Scanner cleared');
      } catch (error) {
        logger.error('Error clearing scanner:', error);
        // Ignore cleanup errors
      }
      this.scanner = null;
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
