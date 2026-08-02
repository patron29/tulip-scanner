import { describe, test, expect } from 'vitest';
import { loadSettings, saveSettings, DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY } from '../utils/settings';

describe('loadSettings', () => {
  test('returns defaults when nothing is stored', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  test('returns a fresh object, not the shared defaults instance', () => {
    const settings = loadSettings();
    settings.display.darkMode = true;
    expect(DEFAULT_SETTINGS.display.darkMode).toBe(false);
  });

  test('survives corrupted JSON', () => {
    localStorage.setItem(SETTINGS_STORAGE_KEY, '{not valid json!!');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  test('merges partial stored settings over defaults', () => {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ display: { darkMode: true } }));
    const settings = loadSettings();
    expect(settings.display.darkMode).toBe(true);
    // Keys missing from storage come from defaults instead of crashing consumers
    expect(settings.display.showPrices).toBe(true);
    expect(settings.notifications.scanReminders).toBe(true);
  });

  test('ignores non-object stored values', () => {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify('weird'));
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);

    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ display: 'oops' }));
    expect(loadSettings().display).toEqual(DEFAULT_SETTINGS.display);
  });
});

describe('saveSettings', () => {
  test('round-trips through loadSettings', () => {
    const custom = loadSettings();
    custom.privacy.personalizedAds = true;
    saveSettings(custom);
    expect(loadSettings().privacy.personalizedAds).toBe(true);
  });
});
