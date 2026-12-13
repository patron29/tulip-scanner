import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import authService from '../services/authService';
import { signInWithGoogle, signInWithApple } from '../services/socialProviders';
import { TIER_FEATURES } from '../utils/tierConfig';
import { logger } from '../utils/logger';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Normalize user data from backend - memoized to prevent recreation
  const normalizeUserData = useCallback((userData) => {
    if (!userData) return null;

    // Ensure all required fields exist with defaults
    return {
      id: userData.id || userData._id,
      email: userData.email,
      name: userData.name || 'User',
      tier: userData.tier || 'free',
      scansRemaining: userData.scansRemaining !== undefined ? userData.scansRemaining : 5,
      scansThisMonth: userData.scansThisMonth || 0,
      lastResetDate: userData.lastResetDate || new Date().toISOString(),
      joinDate: userData.joinDate || new Date().toISOString(),
      subscriptionStartDate: userData.subscriptionStartDate || null,
      subscriptionEndDate: userData.subscriptionEndDate || null
    };
  }, []);

  // Check for saved user session
  useEffect(() => {
    const checkSession = async () => {
      try {
        // Use authService.getStoredUser() instead of direct localStorage access
        const savedUser = authService.getStoredUser();
        const hasToken = authService.validateToken(); // No parameter needed

        if (savedUser && hasToken) {
          const normalized = normalizeUserData(savedUser);

          // Check if month has passed and reset scans
          const lastReset = new Date(normalized.lastResetDate);
          const now = new Date();

          if (now.getMonth() !== lastReset.getMonth() || now.getFullYear() !== lastReset.getFullYear()) {
            normalized.scansThisMonth = 0;

            const tierFeature = TIER_FEATURES[normalized.tier];
            if (tierFeature) {
              normalized.scansRemaining = tierFeature.scansPerMonth === 'Unlimited'
                ? Infinity
                : tierFeature.scansPerMonth;
            } else {
              normalized.scansRemaining = 5; // Default to free tier
            }

            normalized.lastResetDate = now.toISOString();

            // Update localStorage via safe method with quota handling
            try {
              localStorage.setItem('user', JSON.stringify(normalized));
            } catch (storageErr) {
              // Handle quota exceeded error
              if (storageErr.name === 'QuotaExceededError' || storageErr.code === 22) {
                logger.warn('localStorage quota exceeded, attempting cleanup');
                // Try to clear old data and retry
                try {
                  localStorage.removeItem('tulip_saved_products');
                  localStorage.setItem('user', JSON.stringify(normalized));
                } catch (retryErr) {
                  logger.error('Failed to save user after cleanup:', retryErr);
                }
              } else {
                logger.warn('Failed to update user in localStorage:', storageErr);
              }
            }
          }

          setUser(normalized);
        } else {
          // Invalid/missing token, clear session
          authService.logout();
        }
      } catch (err) {
        logger.error('Session check error:', err);
        // Clear potentially corrupted data
        try {
          authService.logout();
        } catch (logoutErr) {
          logger.error('Error during logout:', logoutErr);
        }
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, [normalizeUserData]);

  // Register new user
  const register = useCallback(async (email, password, name) => {
    setError(null);
    setLoading(true);

    try {
      const response = await authService.register(email, password, name);
      logger.log('Register succeeded');

      // response should be { token, user }
      const normalizedUser = normalizeUserData(response.user);

      setUser(normalizedUser);
      // authService already stored to localStorage with correct keys

      return { success: true, user: normalizedUser };
    } catch (err) {
      logger.error('Register error:', err);
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, [normalizeUserData]);

  // Login user
  const login = useCallback(async (email, password) => {
    setError(null);
    setLoading(true);

    try {
      const response = await authService.login(email, password);
      logger.log('Login succeeded');

      // response should be { token, user }
      const normalizedUser = normalizeUserData(response.user);

      setUser(normalizedUser);
      // authService already stored to localStorage with correct keys

      return { success: true, user: normalizedUser };
    } catch (err) {
      logger.error('Login error:', err);
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, [normalizeUserData]);

  // Social login with a genuine provider flow: the provider SDK produces
  // an ID token, our backend verifies it (server/utils/socialAuth.js) and
  // returns our JWT. Until the provider client ids are configured in env,
  // the SDK helpers throw a clear "not available yet" error.
  const socialLogin = useCallback(async (provider) => {
    setError(null);
    try {
      let idToken;
      let name;
      if (provider === 'google') {
        idToken = await signInWithGoogle();
      } else if (provider === 'apple') {
        ({ idToken, name } = await signInWithApple());
      } else {
        throw new Error('Unsupported provider');
      }
      const response = await authService.socialLogin(provider, idToken, name);
      const normalizedUser = normalizeUserData(response.user);
      setUser(normalizedUser);
      return { success: true, user: normalizedUser };
    } catch (err) {
      const message = err.message || 'Social login failed. Please try again.';
      setError(message);
      return { success: false, error: message };
    }
  }, [normalizeUserData]);

  // Logout user
  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
    setError(null);

    // Clear all app data
    try {
      localStorage.removeItem('tulipSettings');
      localStorage.removeItem('tulip_saved_products');

      // Clear rate limiting data
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('rateLimit_')) {
          localStorage.removeItem(key);
        }
      });
    } catch (err) {
      logger.error('Error clearing localStorage during logout:', err);
    }
  }, []);

  // Upgrade user tier
  const upgradeTier = useCallback(async (newTier) => {
    if (!user) return { success: false, error: 'User not logged in' };

    setError(null);
    setLoading(true);

    try {
      const updatedUserData = await authService.updateUserTier(newTier);
      const normalizedUser = normalizeUserData(updatedUserData);

      setUser(normalizedUser);
      // authService already updated localStorage

      return { success: true, user: normalizedUser };
    } catch (err) {
      logger.error('Upgrade error:', err);
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, [user, normalizeUserData]);

  // Decrement scans
  const decrementScans = useCallback(() => {
    if (!user) return;

    if (user.scansRemaining > 0 && user.scansRemaining !== Infinity) {
      const updatedUser = {
        ...user,
        scansRemaining: user.scansRemaining - 1,
        scansThisMonth: user.scansThisMonth + 1
      };
      setUser(updatedUser);

      try {
        localStorage.setItem('user', JSON.stringify(updatedUser));
      } catch (err) {
        // Handle quota exceeded error
        if (err.name === 'QuotaExceededError' || err.code === 22) {
          logger.warn('localStorage quota exceeded during scan decrement');
          // Don't fail silently - the state is updated even if storage fails
        } else {
          logger.error('Error saving scan count to localStorage:', err);
        }
      }
    }
  }, [user]);

  // Sync scans from backend response (to keep frontend in sync with backend)
  const syncScans = useCallback((scansRemaining, scansThisMonth) => {
    if (!user || scansRemaining === undefined) return;

    const updatedUser = {
      ...user,
      scansRemaining: scansRemaining,
      scansThisMonth: scansThisMonth ?? user.scansThisMonth
    };
    setUser(updatedUser);

    try {
      localStorage.setItem('user', JSON.stringify(updatedUser));
    } catch (err) {
      logger.warn('Error syncing scans to localStorage:', err);
    }
  }, [user]);

  // Reset password
  const resetPassword = useCallback(async (email) => {
    setError(null);
    setLoading(true);

    try {
      const result = await authService.resetPassword(email);
      return { success: true, message: result.message };
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  }, []);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const value = {
    user,
    loading,
    error,
    register,
    login,
    socialLogin,
    logout,
    upgradeTier,
    decrementScans,
    syncScans,
    resetPassword,
    clearError
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
