// App settings persistence with a stable shape.
import { logger } from './logger';

export const SETTINGS_STORAGE_KEY = 'tulipSettings';

export const DEFAULT_SETTINGS = {
  notifications: {
    priceAlerts: false,
    scanReminders: true,
    promotions: false,
    appUpdates: true,
  },
  privacy: {
    shareAnalytics: true,
    personalizedAds: false,
    locationServices: true,
  },
  display: {
    darkMode: false,
    compactView: false,
    showPrices: true,
  },
};

// Merge stored settings over the defaults so a partial/older stored shape
// (or corrupted JSON) can never crash consumers that expect every key.
export const loadSettings = () => {
  let stored = null;
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    stored = raw ? JSON.parse(raw) : null;
  } catch (err) {
    logger.error('Failed to load settings from localStorage:', err);
  }

  if (!stored || typeof stored !== 'object') {
    return structuredClone(DEFAULT_SETTINGS);
  }

  const merged = {};
  for (const [category, defaults] of Object.entries(DEFAULT_SETTINGS)) {
    merged[category] = {
      ...defaults,
      ...(typeof stored[category] === 'object' && stored[category] !== null ? stored[category] : {}),
    };
  }
  return merged;
};

export const saveSettings = (settings) => {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (err) {
    logger.error('Failed to save settings to localStorage:', err);
  }
};
