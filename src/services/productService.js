// Product Service - Connects to Backend API
import { config } from '../utils/config';
import logger from '../utils/logger';
import { lookUpOpenFacts } from './openFacts';
import { lookUpLabels } from './officialLabels';
import { normalizeDisplayText, safeUrl } from '../utils/sanitize';

const API_BASE_URL = config.apiUrl;
const DEFAULT_TIMEOUT = 30000; // 30 seconds

// Helper function to create fetch with timeout using AbortController
const fetchWithTimeout = async (url, options = {}, timeout = DEFAULT_TIMEOUT) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('Request timed out. Please check your connection and try again.');
    }
    throw error;
  }
};

export const productService = {
  // Get product information by barcode
  getProductByBarcode: async (barcode) => {
    try {
      const token = localStorage.getItem('token');

      if (!token) {
        throw new Error('No token found. Please login.');
      }

      const response = await fetchWithTimeout(
        `${API_BASE_URL}/products/scan/${encodeURIComponent(barcode)}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      // Check response status before parsing JSON
      if (!response.ok) {
        // Try to parse error message from response
        let errorMessage = 'Failed to get product';
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch {
          // Response body not JSON, use default message
        }

        if (response.status === 404) {
          throw new Error('Product not found');
        }
        if (response.status === 401) {
          throw new Error('Session expired. Please login again.');
        }
        if (response.status === 403) {
          throw new Error(errorMessage || 'Access denied. Please upgrade your plan.');
        }
        if (response.status >= 500) {
          throw new Error('Server error. Please try again later.');
        }
        throw new Error(errorMessage);
      }

      // Parse successful response
      const data = await response.json();

      // Backend returns { success, data: { product, scansRemaining, scansThisMonth } }
      const product = data.data?.product || data.product;
      if (!product) {
        throw new Error('Product data not found in response');
      }

      // Normalize field names from backend to frontend expectations
      const normalizedProduct = {
        ...product,
        // Map averageRating to rating (frontend expects rating)
        rating: product.rating || product.averageRating || 0,
        // Map ingredients/description to ingredients_text, normalized for display.
        // React escapes at render time, so no HTML-escaping here (it would double-encode).
        ingredients_text: normalizeDisplayText(
          product.ingredients_text || product.ingredients || product.description || '',
          5000
        ),
        // Only keep imageUrl if it is a safe http(s) URL (no javascript:/data:).
        imageUrl: safeUrl(product.imageUrl) || null,
        // Attach scan info for caller to use
        _scanInfo: {
          scansRemaining: data.data?.scansRemaining,
          scansThisMonth: data.data?.scansThisMonth
        }
      };

      return normalizedProduct;
    } catch (error) {
      logger.error('Get product error:', error);
      // Re-throw with user-friendly message for network errors
      if (error.message === 'Failed to fetch') {
        throw new Error('Network error. Please check your internet connection.');
      }
      throw error;
    }
  },

  // Search products (if implemented on backend)
  searchProducts: async (query) => {
    try {
      const token = localStorage.getItem('token');

      if (!token) {
        throw new Error('No token found. Please login.');
      }

      const response = await fetchWithTimeout(
        `${API_BASE_URL}/products/search?q=${encodeURIComponent(query)}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      // Check response status before parsing JSON
      if (!response.ok) {
        let errorMessage = 'Search failed';
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch {
          // Response body not JSON, use default message
        }

        if (response.status === 401) {
          throw new Error('Session expired. Please login again.');
        }
        if (response.status >= 500) {
          throw new Error('Server error. Please try again later.');
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      return data.data || [];
    } catch (error) {
      logger.error('Search products error:', error);
      if (error.message === 'Failed to fetch') {
        throw new Error('Network error. Please check your internet connection.');
      }
      throw error;
    }
  },
};

// Get online prices and retailer links for a product
export const getOnlinePrices = async (barcode) => {
  try {
    const token = localStorage.getItem('token');

    if (!token) {
      throw new Error('No token found. Please login.');
    }

    const response = await fetchWithTimeout(
      `${API_BASE_URL}/products/prices/${encodeURIComponent(barcode)}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      let errorMessage = 'Failed to fetch prices';
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
      } catch {
        // Response body not JSON
      }
      throw new Error(errorMessage);
    }

    const data = await response.json();
    return data.data;
  } catch (error) {
    logger.error('Get prices error:', error);
    if (error.message === 'Failed to fetch') {
      throw new Error('Network error. Please check your internet connection.');
    }
    throw error;
  }
};

// Open Food Facts and its sister sites first. For food they are enough when they
// say what is in it. Otherwise the government label databases are asked, and win:
// volunteers' entries for medicine are often wrong.
const lookUpFacts = async (barcode) => {
  let problem;
  const open = await lookUpOpenFacts(barcode).catch((error) => {
    problem = error;
    return null;
  });
  const known = open && (open.ingredients_text || open.allergens.length || open.nutrition.length);
  if (known && /^Open (Pet )?Food Facts$/.test(open.source.name)) return open;

  const label = await lookUpLabels(barcode);
  if (label && open?.imageUrl) return { ...label, imageUrl: open.imageUrl, photoSource: open.source };
  if (label || open) return label || open;
  throw problem;
};

// Alias function for backwards compatibility with existing frontend code
// With an account the API answers and counts the scan. Without one the facts
// come straight from the open product databases.
export const fetchProductFromAPI = async (barcode) => {
  if (!localStorage.getItem('token')) return lookUpFacts(barcode);

  const extra = lookUpFacts(barcode).catch(() => null); // never in the way of the scan
  let product;
  try {
    product = await productService.getProductByBarcode(barcode);
  } catch (error) {
    const facts = error.message === 'Product not found' ? await extra : null;
    if (facts) return facts;
    throw error;
  }
  const facts = await extra;
  if (!facts) return product;
  if (facts.source.kind) return { ...product, ...facts, imageUrl: facts.imageUrl || product.imageUrl };
  const { allergens, traces, nutrition, nutriScore, source } = facts;
  const ingredients_text = product.ingredients_text || facts.ingredients_text;
  return { ...product, ingredients_text, allergens, traces, nutrition, nutriScore, source };
};

export default productService;
