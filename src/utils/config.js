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
  supportedFormats: [
    0,  // QR_CODE
    1,  // AZTEC
    2,  // CODABAR
    3,  // CODE_39
    4,  // CODE_93
    5,  // CODE_128
    6,  // DATA_MATRIX
    7,  // MAXICODE
    8,  // ITF
    9,  // EAN_13
    10, // EAN_8
    11, // PDF_417
    12, // RSS_14
    13, // RSS_EXPANDED
    14, // UPC_A
    15, // UPC_E
    16, // UPC_EAN_EXTENSION
  ]
};

export default config;
