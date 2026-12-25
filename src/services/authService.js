// Authentication Service - Connects to Backend API
import { config } from '../utils/config';
import { logger } from '../utils/logger';
import { normalizeDisplayText } from '../utils/sanitize';
import { ValidationRules } from '../utils/validation';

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

// Validate and normalize user data (returns a new object to avoid mutation)
const validateUserData = (user) => {
  if (!user) {
    logger.error('No user data received from backend');
    return null;
  }

  // Create a new object to avoid mutating the original
  const validatedUser = { ...user };

  // Ensure tier is valid
  const validTiers = ['free', 'basic', 'premium'];
  if (!validatedUser.tier || !validTiers.includes(validatedUser.tier)) {
    logger.warn('Invalid or missing tier, defaulting to free:', validatedUser.tier);
    validatedUser.tier = 'free';
  }

  // Ensure scansRemaining exists
  if (validatedUser.scansRemaining === undefined || validatedUser.scansRemaining === null) {
    logger.warn('Missing scansRemaining, setting default');
    validatedUser.scansRemaining = validatedUser.tier === 'premium' ? 'unlimited' : 5;
  }

  // The API does not send a date. Without one, the stored count of scans would
  // never start again in a new month.
  validatedUser.lastResetDate ??= new Date().toISOString();

  // Ensure all required fields exist
  if (!validatedUser.id && !validatedUser._id) {
    logger.error('User missing ID field');
  }
  if (!validatedUser.email) {
    logger.error('User missing email field');
  }
  if (!validatedUser.name) {
    logger.warn('User missing name field');
    validatedUser.name = 'User';
  }

  return validatedUser;
};

export const authService = {
  // Register new user (alias for 'signup')
  register: async (email, password, name) => {
    const sanitizedName = normalizeDisplayText(name, 100);

    // Validate email. Never remove characters from it: that makes it someone
    // else's address.
    const emailValidation = ValidationRules.validateEmail(email?.trim());
    if (!emailValidation.isValid) {
      throw new Error(emailValidation.errors[0]);
    }

    // Validate password
    const passwordValidation = ValidationRules.validatePassword(password);
    if (!passwordValidation.isValid) {
      throw new Error(passwordValidation.errors[0]);
    }

    try {
      logger.log('Sending signup request to backend...');

      const response = await fetchWithTimeout(API_BASE_URL + '/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: emailValidation.cleanValue,
          password,
          name: sanitizedName
        }),
      });

      const data = await response.json();
      logger.log('Backend signup response received', { ok: response.ok });

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed');
      }

      // Validate and normalize user data
      const validatedUser = validateUserData(data.data.user);

      if (!validatedUser) {
        throw new Error('Invalid user data received from backend');
      }

      // Store token and user data
      if (data.data.token) {
        localStorage.setItem('token', data.data.token);
        localStorage.setItem('user', JSON.stringify(validatedUser));
        logger.log('User data stored successfully');
      } else {
        throw new Error('No token received from backend');
      }

      return { token: data.data.token, user: validatedUser };
    } catch (error) {
      logger.error('Registration error:', error);
      throw new Error(handleNetworkError(error));
    }
  },

  // Login user
  login: async (email, password) => {
    // Validate email. Never remove characters from it: that makes it someone
    // else's address.
    const emailValidation = ValidationRules.validateEmail(email?.trim());
    if (!emailValidation.isValid) {
      throw new Error(emailValidation.errors[0]);
    }

    try {
      logger.log('Sending login request to backend...');

      const response = await fetchWithTimeout(API_BASE_URL + '/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: emailValidation.cleanValue,
          password
        }),
      });

      const data = await response.json();
      logger.log('Backend login response received', { ok: response.ok });

      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      // Validate and normalize user data
      const validatedUser = validateUserData(data.data.user);

      if (!validatedUser) {
        throw new Error('Invalid user data received from backend');
      }

      // Store token and user data
      if (data.data.token) {
        localStorage.setItem('token', data.data.token);
        localStorage.setItem('user', JSON.stringify(validatedUser));
        logger.log('User data stored successfully');
      } else {
        throw new Error('No token received from backend');
      }

      return { token: data.data.token, user: validatedUser };
    } catch (error) {
      logger.error('Login error:', error);
      throw new Error(handleNetworkError(error));
    }
  },

  // Social login (Google/Apple). The provider SDK (see socialProviders.js)
  // produces an ID token; the backend verifies it and returns our JWT.
  // Identity is never asserted from client-side profile fields.
  socialLogin: async (provider, idToken, name) => {
    try {
      let endpoint;
      let body;

      if (provider === 'google') {
        endpoint = API_BASE_URL + '/auth/google';
        body = { idToken };
      } else if (provider === 'apple') {
        endpoint = API_BASE_URL + '/auth/apple';
        body = {
          idToken,
          // Display-only, first sign-in only. Identity comes from the token.
          name: name ? normalizeDisplayText(name, 100) : undefined
        };
      } else {
        throw new Error('Unsupported provider');
      }

      logger.log('Sending ' + provider + ' login request to backend...');

      const response = await fetchWithTimeout(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();
      logger.log('Backend social login response received', { provider, ok: response.ok });

      if (!response.ok) {
        throw new Error(data.message || 'Social login failed');
      }

      // Validate and normalize user data
      const validatedUser = validateUserData(data.data.user);

      if (!validatedUser) {
        throw new Error('Invalid user data received from backend');
      }

      // Store token and user data
      if (data.data.token) {
        localStorage.setItem('token', data.data.token);
        localStorage.setItem('user', JSON.stringify(validatedUser));
        logger.log('User data stored successfully');
      } else {
        throw new Error('No token received from backend');
      }

      return { token: data.data.token, user: validatedUser };
    } catch (error) {
      logger.error('Social login error:', error);
      throw new Error(handleNetworkError(error));
    }
  },

  // Get current user from backend
  getCurrentUser: async () => {
    try {
      const token = localStorage.getItem('token');

      if (!token) {
        throw new Error('No token found');
      }

      const response = await fetchWithTimeout(API_BASE_URL + '/auth/me', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        // If unauthorized, clear stored data
        if (response.status === 401) {
          authService.logout();
        }
        throw new Error(data.message || 'Failed to get user');
      }

      // Validate and normalize user data
      const validatedUser = validateUserData(data.data.user);

      if (!validatedUser) {
        throw new Error('Invalid user data received from backend');
      }

      // Update stored user data
      localStorage.setItem('user', JSON.stringify(validatedUser));

      return validatedUser;
    } catch (error) {
      logger.error('Get current user error:', error);
      throw new Error(handleNetworkError(error));
    }
  },

  // Change the plan. Going back to free cancels the subscription.
  updateUserTier: async (newTier) => {
    try {
      const token = localStorage.getItem('token');

      if (!token) {
        throw new Error('No token found');
      }

      const cancelling = newTier === 'free';
      const response = await fetchWithTimeout(
        API_BASE_URL + (cancelling ? '/auth/downgrade' : '/auth/upgrade'),
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + token,
          },
          body: cancelling ? undefined : JSON.stringify({ tier: newTier }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Upgrade failed');
      }

      // Validate and normalize user data
      const validatedUser = validateUserData(data.data.user);

      if (!validatedUser) {
        throw new Error('Invalid user data received from backend');
      }

      // Update stored user data
      localStorage.setItem('user', JSON.stringify(validatedUser));

      return validatedUser;
    } catch (error) {
      logger.error('Upgrade error:', error);
      throw new Error(handleNetworkError(error));
    }
  },

  // Validate token (checks if user is authenticated)
  validateToken: () => {
    const token = localStorage.getItem('token');
    return !!token;
  },

  // Logout user
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    logger.log('User logged out, cleared localStorage');
    return true;
  },

  // Get stored token
  getToken: () => {
    return localStorage.getItem('token');
  },

  // Get stored user (without API call)
  getStoredUser: () => {
    const user = localStorage.getItem('user');
    if (!user) return null;

    try {
      const parsedUser = JSON.parse(user);
      return validateUserData(parsedUser);
    } catch (error) {
      logger.error('Error parsing stored user data:', error);
      return null;
    }
  },

  // Check if user is authenticated
  isAuthenticated: () => {
    return !!localStorage.getItem('token');
  },

  // CSRF token methods (kept for compatibility, but not used with JWT)
  getCSRFToken: () => {
    return 'not-needed-with-jwt';
  },

  validateCSRFToken: () => {
    return true;
  },

  // Reset password placeholder (implement when backend supports it)
  resetPassword: async (email) => {
    throw new Error('Password reset not yet implemented on backend');
  }
};

export default authService;
