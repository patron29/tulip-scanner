// Scan Service - Connects to Backend API
import { config } from '../utils/config';
import { logger } from '../utils/logger';
import { sanitizeBarcode, normalizeDisplayText } from '../utils/sanitize';

const API_BASE_URL = config.apiUrl;

// Network timeout for fetch requests (30 seconds)
const FETCH_TIMEOUT = 30000;

// Fetch with timeout
const fetchWithTimeout = async (url, options = {}, timeout = FETCH_TIMEOUT) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('Request timeout - please check your internet connection');
    }
    throw error;
  }
};

// Handle network errors
const handleNetworkError = (error) => {
  if (!navigator.onLine) {
    return 'No internet connection. Please check your network.';
  }

  if (error.message?.includes('timeout')) {
    return 'Request timeout - please try again';
  }

  if (error.message?.includes('Failed to fetch')) {
    return 'Unable to connect to server. Please try again later.';
  }

  return error.message || 'An unexpected error occurred';
};

export const scanService = {
  // Record a new scan
  recordScan: async (barcode, productName, prices) => {
    try {
      const token = localStorage.getItem('token');

      if (!token) {
        throw new Error('No token found. Please login.');
      }

      // Sanitize inputs. normalizeDisplayText (not HTML-escaping) so the name
      // stored server-side is the real product name, not an entity-encoded copy.
      const sanitizedBarcode = sanitizeBarcode(barcode);
      const sanitizedProductName = normalizeDisplayText(productName);

      // Validate inputs
      if (!sanitizedBarcode) {
        throw new Error('Invalid barcode');
      }

      if (!sanitizedProductName) {
        throw new Error('Invalid product name');
      }

      const response = await fetchWithTimeout(`${API_BASE_URL}/scans`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          barcode: sanitizedBarcode,
          productName: sanitizedProductName,
          prices
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to record scan');
      }

      return data.data;
    } catch (error) {
      logger.error('Record scan error:', error);
      throw new Error(handleNetworkError(error));
    }
  },

  // Get scan history
  getScanHistory: async () => {
    try {
      const token = localStorage.getItem('token');

      if (!token) {
        throw new Error('No token found. Please login.');
      }

      const response = await fetchWithTimeout(`${API_BASE_URL}/scans/history`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to get scan history');
      }

      return data.data;
    } catch (error) {
      logger.error('Get scan history error:', error);
      throw new Error(handleNetworkError(error));
    }
  },
};

export default scanService;
