// Application configuration.
// Vite exposes env vars prefixed with VITE_ on import.meta.env. import.meta.env.MODE
// is 'development' under `vite`/`vite dev` and 'production' under `vite build`.
const env = import.meta.env;
const environment = env.VITE_ENV || env.MODE || 'development';

export const config = {
  apiUrl: env.VITE_API_URL || '/api',
  environment,
  isDevelopment: environment === 'development',
  isProduction: environment === 'production',
};

// Scanner configuration
export const scannerConfig = {
  fps: 10,
  qrboxWidth: 250,
  qrboxHeight: 250,
  aspectRatio: 1.0,
  // Only the barcodes shops use for products (html5-qrcode's numbers). A QR code
  // or a stock label also holds digits, and those would look up a wrong product.
  supportedFormats: [
    8,  // ITF (cases)
    9,  // EAN_13
    10, // EAN_8
    14, // UPC_A
    15, // UPC_E
  ]
};

export default config;
