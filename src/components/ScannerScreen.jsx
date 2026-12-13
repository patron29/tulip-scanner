import React, { useEffect, useState, useRef, useCallback } from 'react';
import { X, Loader, AlertCircle, Keyboard, Camera } from 'lucide-react';
import barcodeScanner from '../services/barcodeScanner';
import { logger } from '../utils/logger';

const ScannerScreen = ({
  setCurrentScreen,
  isScanning,
  simulateScan,
  onBarcodeDetected,
  scanError,
  onClearScanError,
}) => {
  const [hasPermission, setHasPermission] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');
  const lastDetectedBarcode = useRef(null);
  const detectionCooldown = useRef(false);
  const cooldownTimeout = useRef(null);
  // Mirror the latest callbacks so the scanner effect never needs to re-run
  const callbacksRef = useRef({ onBarcodeDetected, simulateScan });

  useEffect(() => {
    callbacksRef.current = { onBarcodeDetected, simulateScan };
  }, [onBarcodeDetected, simulateScan]);

  // Cleanup cooldown timeout on unmount
  useEffect(() => {
    return () => {
      if (cooldownTimeout.current) {
        clearTimeout(cooldownTimeout.current);
      }
    };
  }, []);

  // Debounced barcode handling: ignore repeats of the same code and
  // rapid-fire detections within a 2s cooldown window.
  const handleBarcodeDetected = useCallback((barcode) => {
    if (detectionCooldown.current) return;
    if (!barcode) return;
    if (lastDetectedBarcode.current === barcode) return;

    detectionCooldown.current = true;
    lastDetectedBarcode.current = barcode;

    if (cooldownTimeout.current) {
      clearTimeout(cooldownTimeout.current);
    }
    cooldownTimeout.current = setTimeout(() => {
      detectionCooldown.current = false;
    }, 2000);

    const { onBarcodeDetected: onDetected, simulateScan: onSimulate } = callbacksRef.current;
    if (onDetected) {
      onDetected(barcode);
    } else if (onSimulate) {
      onSimulate();
    }
  }, []);

  const applyCameraError = useCallback((err) => {
    if (err.name === 'NotAllowedError' || err.message?.includes('Permission')) {
      setError('Camera permission denied. Please allow camera access to scan products.');
    } else if (err.name === 'NotFoundError' || err.message?.includes('No cameras')) {
      setError('No camera found on your device.');
    } else if (err.name === 'NotReadableError') {
      setError('Camera is already in use by another application.');
    } else {
      setError('Unable to access camera. Please check your browser settings.');
    }
    setHasPermission(false);
    setIsLoading(false);
  }, []);

  // Start (or restart) the camera. ensureStarted waits out any in-flight
  // teardown (StrictMode remounts, rapid navigation) and re-inits as needed.
  const startCamera = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      await barcodeScanner.ensureStarted(
        'barcode-scanner-container',
        handleBarcodeDetected,
        () => {} // start errors are surfaced via the thrown error below
      );

      setHasPermission(true);
      setIsLoading(false);
    } catch (err) {
      logger.error('Failed to start camera:', err);
      applyCameraError(err);
      throw err;
    }
  }, [applyCameraError, handleBarcodeDetected]);

  // Initialize scanner on mount. The container div is ALWAYS rendered (the
  // overlays sit on top of it), so Html5Qrcode's constructor can find it.
  useEffect(() => {
    let cancelled = false;

    startCamera().catch(() => {
      // state updates handled in startCamera; swallow to avoid unhandled rejection
      if (cancelled) return;
    });

    // Cleanup on unmount. destroy() waits for an in-flight start and shuts the
    // camera down even if the unmount happened mid-start.
    return () => {
      cancelled = true;
      barcodeScanner.destroy().catch((err) => {
        logger.error('Error destroying scanner:', err);
      });
    };
  }, [startCamera]);

  // Retry after a failed scan lookup: clear the error and turn the camera
  // back on (it stops itself after each detection).
  const handleScanAgain = useCallback(() => {
    lastDetectedBarcode.current = null;
    detectionCooldown.current = false;
    if (onClearScanError) onClearScanError();
    startCamera().catch(() => {});
  }, [onClearScanError, startCamera]);

  // Handle close
  const handleClose = async () => {
    await barcodeScanner.destroy();
    setCurrentScreen('home');
  };

  // Handle manual barcode submission
  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (manualBarcode.trim()) {
      // Reset debounce state for manual entry to allow re-scanning same barcode
      lastDetectedBarcode.current = null;
      detectionCooldown.current = false;
      handleBarcodeDetected(manualBarcode.trim());
    }
  };

  // Toggle manual input
  const toggleManualInput = () => {
    // Only pause/resume if scanner is initialized and active
    const scannerState = barcodeScanner.getState();

    if (!showManualInput && scannerState === 'SCANNING') {
      barcodeScanner.pause();
    } else if (showManualInput && scannerState === 'PAUSED') {
      barcodeScanner.resume();
    }

    setShowManualInput(!showManualInput);
  };

  const cameraFailed = hasPermission === false || Boolean(error);

  return (
    <div className="min-h-screen bg-black relative">
      {/* Scanner container - html5-qrcode renders here. Must stay mounted in
          every state so init() can find it; overlays render above it. */}
      <div
        id="barcode-scanner-container"
        className="absolute inset-0 w-full h-full"
        style={{ minHeight: '100vh' }}
      />

      {/* Close button */}
      <button
        onClick={handleClose}
        className="absolute top-8 left-8 text-white bg-white bg-opacity-20 rounded-full p-3 backdrop-blur-sm z-20"
        aria-label="Close scanner"
      >
        <X size={24} aria-hidden="true" />
      </button>

      {/* Manual input toggle button */}
      <button
        onClick={toggleManualInput}
        className="absolute top-8 right-8 text-white bg-white bg-opacity-20 rounded-full p-3 backdrop-blur-sm z-20"
        aria-label={showManualInput ? 'Use camera scanner' : 'Enter barcode manually'}
      >
        {showManualInput ? <Camera size={24} aria-hidden="true" /> : <Keyboard size={24} aria-hidden="true" />}
      </button>

      {/* Screen reader announcements for scanner state */}
      <div aria-live="polite" role="status" className="sr-only">
        {isLoading
          ? 'Initializing camera'
          : scanError
            ? `Scan failed: ${scanError}`
            : cameraFailed
              ? `Camera unavailable: ${error}`
              : isScanning
                ? 'Processing barcode'
                : showManualInput
                  ? 'Manual barcode entry'
                  : 'Camera ready. Position a barcode within the frame.'}
      </div>

      {/* Loading state */}
      {isLoading ? (
        <div className="absolute inset-0 flex items-center justify-center z-10 bg-black">
          <div className="text-center">
            <Loader size={48} className="text-white animate-spin motion-reduce:animate-none mx-auto mb-4" aria-hidden="true" />
            <p className="text-white text-lg">Initializing camera...</p>
          </div>
        </div>
      ) : scanError ? (
        /* Scan lookup failed (e.g. product not found) - camera has stopped */
        <div className="absolute inset-0 flex items-center justify-center px-8 z-10 bg-black bg-opacity-80">
          <div className="bg-white bg-opacity-10 rounded-3xl p-8 backdrop-blur-sm max-w-sm text-center" role="alert">
            <AlertCircle size={48} className="text-yellow-400 mx-auto mb-4" aria-hidden="true" />
            <h3 className="text-white text-xl font-semibold mb-2">Scan Failed</h3>
            <p className="text-white text-opacity-90 mb-6">{scanError}</p>
            <div className="space-y-3">
              <button
                onClick={handleScanAgain}
                className="w-full bg-white text-black px-6 py-3 rounded-full font-semibold"
              >
                Scan Again
              </button>
              <button
                onClick={() => {
                  if (onClearScanError) onClearScanError();
                  setShowManualInput(true);
                }}
                className="w-full bg-transparent border-2 border-white text-white px-6 py-3 rounded-full font-semibold"
              >
                Enter Barcode Manually
              </button>
            </div>
          </div>
        </div>
      ) : cameraFailed ? (
        /* Camera error state */
        <div className="absolute inset-0 flex items-center justify-center px-8 z-10 bg-black">
          <div className="bg-white bg-opacity-10 rounded-3xl p-8 backdrop-blur-sm max-w-sm text-center" role="alert">
            <AlertCircle size={48} className="text-yellow-400 mx-auto mb-4" aria-hidden="true" />
            <h3 className="text-white text-xl font-semibold mb-2">Camera Access Required</h3>
            <p className="text-white text-opacity-90 mb-6">
              {error || 'Please allow camera access to scan product barcodes.'}
            </p>
            <div className="space-y-3">
              <button
                onClick={() => startCamera().catch(() => {})}
                className="w-full bg-white text-black px-6 py-3 rounded-full font-semibold"
              >
                Try Again
              </button>
              <button
                onClick={() => setShowManualInput(true)}
                className="w-full bg-transparent border-2 border-white text-white px-6 py-3 rounded-full font-semibold"
              >
                Enter Barcode Manually
              </button>
            </div>
          </div>
        </div>
      ) : showManualInput ? (
        /* Manual input mode */
        <div className="absolute inset-0 flex items-center justify-center px-8 z-10 bg-black bg-opacity-80">
          <div className="bg-white bg-opacity-10 rounded-3xl p-8 backdrop-blur-sm max-w-sm w-full">
            <h3 className="text-white text-xl font-semibold mb-4 text-center" id="manual-barcode-heading">Enter Barcode</h3>
            <form onSubmit={handleManualSubmit}>
              <label htmlFor="manual-barcode-input" className="sr-only">
                Barcode number
              </label>
              <input
                id="manual-barcode-input"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={manualBarcode}
                onChange={(e) => setManualBarcode(e.target.value)}
                placeholder="Enter barcode number"
                className="w-full px-4 py-3 rounded-xl bg-white bg-opacity-20 text-white placeholder-white placeholder-opacity-60 border border-white border-opacity-30 focus:outline-none focus:border-opacity-60 mb-4"
                autoFocus
              />
              <button
                type="submit"
                disabled={!manualBarcode.trim()}
                className="w-full bg-white text-black px-6 py-3 rounded-full font-semibold disabled:opacity-50"
              >
                Search Product
              </button>
            </form>
            <p className="text-white text-center text-sm mt-4 opacity-75">
              Find the barcode number under the barcode lines on the product
            </p>
          </div>
        </div>
      ) : (
        /* Scanner view overlays */
        <>
          {/* Scanning overlay */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
            <div className="relative">
              {/* Scanning frame */}
              <div className="w-64 h-64 relative">
                {/* Corner markers */}
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-green-400 rounded-tl-lg"></div>
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-green-400 rounded-tr-lg"></div>
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-green-400 rounded-bl-lg"></div>
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-green-400 rounded-br-lg"></div>

                {/* Center icon when processing */}
                {isScanning && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Loader size={48} className="text-white animate-spin motion-reduce:animate-none" aria-hidden="true" />
                  </div>
                )}
              </div>

              {/* Instructions */}
              <p className="text-white text-center mt-6 text-lg">
                Position barcode within frame
              </p>
            </div>
          </div>

          {/* Bottom overlay */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-8 pointer-events-auto z-10">
            <button
              onClick={toggleManualInput}
              className="w-full bg-white bg-opacity-20 text-white px-8 py-4 rounded-full font-semibold backdrop-blur-sm"
            >
              Enter Barcode Manually
            </button>

            <p className="text-white text-center text-sm mt-4 opacity-75">
              Make sure the barcode is clearly visible and well-lit
            </p>
          </div>

          {/* Top gradient */}
          <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-black to-transparent pointer-events-none z-10"></div>
        </>
      )}

      {/* Custom styles for html5-qrcode */}
      <style>{`
        #barcode-scanner-container video {
          object-fit: cover !important;
          width: 100% !important;
          height: 100% !important;
        }
        #barcode-scanner-container {
          position: relative;
        }
        /* Hide the default UI elements from html5-qrcode */
        #barcode-scanner-container > div:last-child {
          display: none !important;
        }
        #qr-shaded-region {
          border: none !important;
        }
      `}</style>
    </div>
  );
};

export default ScannerScreen;
