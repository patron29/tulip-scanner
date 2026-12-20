import React, { useEffect, useState, useRef, useCallback } from 'react';
import { X, Loader } from 'lucide-react';
import barcodeScanner from '../services/barcodeScanner';
import { logger } from '../utils/logger';

// The scanner is always dark, so its buttons do not follow the theme
const LIGHT_BUTTON = 'flex min-h-[48px] w-full items-center justify-center rounded-full bg-white px-6 font-semibold text-black disabled:opacity-50';
const OUTLINE_BUTTON = 'flex min-h-[48px] w-full items-center justify-center rounded-full border-2 border-white/70 px-6 font-semibold text-white';

const Message = ({ title, text, children }) => (
  <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/90 px-6">
    <div role="alert" className="w-full max-w-sm text-center">
      <h2 className="text-2xl font-bold">{title}</h2>
      <p className="mt-2 text-white/80">{text}</p>
      <div className="mt-6 space-y-3">{children}</div>
    </div>
  </div>
);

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
    } else if (showManualInput && scannerState !== 'SCANNING') {
      // The camera stopped after a scan or never started
      startCamera().catch(() => {});
    }

    setShowManualInput(!showManualInput);
  };

  const cameraFailed = hasPermission === false || Boolean(error);

  return (
    <div className="relative h-full min-h-[480px] bg-black text-white">
      {/* Scanner container - html5-qrcode renders here. Must stay mounted in
          every state so init() can find it; overlays render above it. */}
      <div id="barcode-scanner-container" className="absolute inset-0 h-full w-full" />

      <button
        type="button"
        onClick={handleClose}
        className="absolute left-4 top-4 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-black/60"
        aria-label="Close scanner"
      >
        <X size={24} aria-hidden="true" />
      </button>

      {/* Screen reader announcements for scanner state */}
      <div aria-live="polite" role="status" className="sr-only">
        {isLoading
          ? 'Initializing camera'
          : scanError
            ? `Scan failed: ${scanError}`
            : showManualInput
              ? 'Manual barcode entry'
              : cameraFailed
                ? `Camera unavailable: ${error}`
                : isScanning
                  ? 'Processing barcode'
                  : 'Camera ready. Position a barcode within the frame.'}
      </div>

      {isLoading ? (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-black">
          <Loader size={40} className="animate-spin" aria-hidden="true" />
          <p className="text-lg">Initializing camera…</p>
        </div>
      ) : scanError ? (
        /* Scan lookup failed (e.g. product not found) - camera has stopped */
        <Message title="Scan Failed" text={scanError}>
          <button type="button" onClick={handleScanAgain} className={LIGHT_BUTTON}>Scan Again</button>
          <button
            type="button"
            onClick={() => {
              if (onClearScanError) onClearScanError();
              setShowManualInput(true);
            }}
            className={OUTLINE_BUTTON}
          >
            Type the barcode
          </button>
        </Message>
      ) : showManualInput ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/90 px-6">
          <form onSubmit={handleManualSubmit} className="w-full max-w-sm">
            <label htmlFor="manual-barcode-input" className="text-2xl font-bold">Type the barcode</label>
            <p className="mt-1 text-white/80">It&rsquo;s the number under the black lines.</p>
            <input
              id="manual-barcode-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={manualBarcode}
              onChange={(e) => setManualBarcode(e.target.value)}
              placeholder="8 to 14 digits"
              className="mt-5 h-14 w-full rounded-xl border border-white/40 bg-white/10 px-4 text-xl tabular-nums text-white placeholder:text-white/60 focus:border-white focus:outline-none"
              autoFocus
            />
            <button type="submit" disabled={!manualBarcode.trim() || isScanning} className={`${LIGHT_BUTTON} mt-4`}>
              {isScanning ? 'Looking it up…' : 'Look up'}
            </button>
            <button type="button" onClick={toggleManualInput} className={`${OUTLINE_BUTTON} mt-3`}>
              Use the camera
            </button>
          </form>
        </div>
      ) : cameraFailed ? (
        <Message title="Tulip can’t use the camera" text={error || 'Allow camera access to scan a barcode.'}>
          <button type="button" onClick={() => startCamera().catch(() => {})} className={LIGHT_BUTTON}>Try Again</button>
          <button type="button" onClick={() => setShowManualInput(true)} className={OUTLINE_BUTTON}>Type the barcode</button>
        </Message>
      ) : (
        <>
          {/* Same size and place as the area html5-qrcode reads (scannerConfig) */}
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="relative h-[250px] w-[250px]">
              {['left-0 top-0 rounded-tl-2xl border-l-4 border-t-4', 'right-0 top-0 rounded-tr-2xl border-r-4 border-t-4', 'bottom-0 left-0 rounded-bl-2xl border-b-4 border-l-4', 'bottom-0 right-0 rounded-br-2xl border-b-4 border-r-4'].map((corner) => (
                <span key={corner} className={`absolute h-12 w-12 border-petal ${corner}`} />
              ))}
              {isScanning && (
                <span className="absolute inset-0 flex items-center justify-center">
                  <Loader size={48} className="animate-spin" aria-hidden="true" />
                </span>
              )}
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 z-10 bg-black/70 px-6 pb-6 pt-5 text-center">
            <p className="text-lg font-semibold">Position barcode within frame</p>
            <p className="text-sm text-white/80">Hold steady in good light.</p>
            <button type="button" onClick={toggleManualInput} className={`${OUTLINE_BUTTON} mx-auto mt-4 max-w-sm`}>
              Type the barcode
            </button>
          </div>
        </>
      )}

      {/* Custom styles for html5-qrcode */}
      <style>{`
        #barcode-scanner-container video {
          object-fit: cover !important;
          width: 100% !important;
          height: 100% !important;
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
