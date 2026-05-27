import React, { useEffect, useState, useRef } from 'react';
import { X, Loader, AlertCircle, Keyboard, Camera } from 'lucide-react';
import barcodeScanner from '../services/barcodeScanner';

const ScannerScreen = ({ setCurrentScreen, isScanning, simulateScan, onBarcodeDetected }) => {
  const [hasPermission, setHasPermission] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');
  const scannerInitialized = useRef(false);
  const lastDetectedBarcode = useRef(null);
  const detectionCooldown = useRef(false);
  const cooldownTimeout = useRef(null);

  // Cleanup cooldown timeout on unmount
  useEffect(() => {
    return () => {
      if (cooldownTimeout.current) {
        clearTimeout(cooldownTimeout.current);
      }
    };
  }, []);

  // Handle barcode detection with debouncing to prevent race conditions
  const handleBarcodeDetected = useRef((barcode) => {
    // Prevent duplicate detections within cooldown period
    if (detectionCooldown.current) return;
    if (!barcode) return;

    // Prevent same barcode being processed twice in a row
    if (lastDetectedBarcode.current === barcode) return;

    // Set cooldown to prevent rapid-fire detections
    detectionCooldown.current = true;
    lastDetectedBarcode.current = barcode;

    // Clear any existing timeout
    if (cooldownTimeout.current) {
      clearTimeout(cooldownTimeout.current);
    }

    // Reset cooldown after 2 seconds
    cooldownTimeout.current = setTimeout(() => {
      detectionCooldown.current = false;
    }, 2000);

    if (onBarcodeDetected) {
      onBarcodeDetected(barcode);
    } else if (simulateScan) {
      simulateScan();
    }
  });

  // Update the ref when callbacks change
  useEffect(() => {
    handleBarcodeDetected.current = (barcode) => {
      // Prevent duplicate detections within cooldown period
      if (detectionCooldown.current) return;
      if (!barcode) return;

      // Prevent same barcode being processed twice in a row
      if (lastDetectedBarcode.current === barcode) return;

      // Set cooldown to prevent rapid-fire detections
      detectionCooldown.current = true;
      lastDetectedBarcode.current = barcode;

      // Clear any existing timeout
      if (cooldownTimeout.current) {
        clearTimeout(cooldownTimeout.current);
      }

      // Reset cooldown after 2 seconds
      cooldownTimeout.current = setTimeout(() => {
        detectionCooldown.current = false;
      }, 2000);

      if (onBarcodeDetected) {
        onBarcodeDetected(barcode);
      } else if (simulateScan) {
        simulateScan();
      }
    };
  }, [onBarcodeDetected, simulateScan]);

  // Handle scanner error - stable reference
  const handleScannerError = useRef((err) => {
    setError(err.message || 'Failed to start scanner');
    setHasPermission(false);
    setIsLoading(false);
  });

  // Initialize scanner
  useEffect(() => {
    const initScanner = async () => {
      if (scannerInitialized.current) return;

      try {
        setIsLoading(true);
        setError('');

        // Initialize the scanner with the container ID
        await barcodeScanner.init('barcode-scanner-container');

        // Start scanning with back camera using stable refs
        await barcodeScanner.startScanningWithBackCamera(
          (barcode) => handleBarcodeDetected.current(barcode),
          (err) => handleScannerError.current(err)
        );

        setHasPermission(true);
        setIsLoading(false);
        scannerInitialized.current = true;

      } catch (err) {
        setHasPermission(false);
        setIsLoading(false);

        if (err.name === 'NotAllowedError' || err.message?.includes('Permission')) {
          setError('Camera permission denied. Please allow camera access to scan products.');
        } else if (err.name === 'NotFoundError' || err.message?.includes('No cameras')) {
          setError('No camera found on your device.');
        } else if (err.name === 'NotReadableError') {
          setError('Camera is already in use by another application.');
        } else {
          setError('Unable to access camera. Please check your browser settings.');
        }
      }
    };

    initScanner();

    // Cleanup on unmount - must be synchronous
    return () => {
      scannerInitialized.current = false;
      void barcodeScanner.destroy().catch(() => {});
    };
  }, []); // Empty deps - callbacks are stable via refs

  // Handle close
  const handleClose = async () => {
    await barcodeScanner.destroy();
    setCurrentScreen('home');
  };

  // Handle manual barcode submission
  const handleManualSubmit = (e) => {
    e.preventDefault();
    console.log('[ScannerScreen] handleManualSubmit called, manualBarcode:', manualBarcode);
    if (manualBarcode.trim()) {
      console.log('[ScannerScreen] Calling handleBarcodeDetected with:', manualBarcode.trim());
      // Reset debounce state for manual entry to allow re-scanning same barcode
      lastDetectedBarcode.current = null;
      detectionCooldown.current = false;
      handleBarcodeDetected.current(manualBarcode.trim());
    } else {
      console.log('[ScannerScreen] manualBarcode is empty after trim');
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

  return (
    <div className="min-h-screen bg-black relative">
      {/* Close button */}
      <button
        onClick={handleClose}
        className="absolute top-8 left-8 text-white bg-white bg-opacity-20 rounded-full p-3 backdrop-blur-sm z-20"
        aria-label="Close scanner"
      >
        <X size={24} />
      </button>

      {/* Manual input toggle button */}
      <button
        onClick={toggleManualInput}
        className="absolute top-8 right-8 text-white bg-white bg-opacity-20 rounded-full p-3 backdrop-blur-sm z-20"
        aria-label="Enter barcode manually"
      >
        {showManualInput ? <Camera size={24} /> : <Keyboard size={24} />}
      </button>

      {/* Loading state */}
      {isLoading ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <Loader size={48} className="text-white animate-spin mx-auto mb-4" />
            <p className="text-white text-lg">Initializing camera...</p>
          </div>
        </div>
      ) : hasPermission === false || error ? (
        /* Error state */
        <div className="absolute inset-0 flex items-center justify-center px-8">
          <div className="bg-white bg-opacity-10 rounded-3xl p-8 backdrop-blur-sm max-w-sm text-center">
            <AlertCircle size={48} className="text-yellow-400 mx-auto mb-4" />
            <h3 className="text-white text-xl font-semibold mb-2">Camera Access Required</h3>
            <p className="text-white text-opacity-90 mb-6">
              {error || 'Please allow camera access to scan product barcodes.'}
            </p>
            <div className="space-y-3">
              <button
                onClick={() => window.location.reload()}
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
        <div className="absolute inset-0 flex items-center justify-center px-8">
          <div className="bg-white bg-opacity-10 rounded-3xl p-8 backdrop-blur-sm max-w-sm w-full">
            <h3 className="text-white text-xl font-semibold mb-4 text-center">Enter Barcode</h3>
            <form onSubmit={handleManualSubmit}>
              <input
                type="text"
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
        /* Scanner view */
        <>
          {/* Scanner container - html5-qrcode renders here */}
          <div 
            id="barcode-scanner-container" 
            className="absolute inset-0 w-full h-full"
            style={{ minHeight: '100vh' }}
          />

          {/* Scanning overlay */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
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
                    <Loader size={48} className="text-white animate-spin" />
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
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-8 pointer-events-auto">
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
          <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-black to-transparent pointer-events-none"></div>
        </>
      )}

      {/* Custom styles for html5-qrcode */}
      <style jsx="true">{`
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