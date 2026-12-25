import React from 'react';
import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AuthProvider } from '../contexts/AuthContext';
import AppContent from '../components/AppContent';
import { ValidationRules } from '../utils/validation';

// What an older version, or something else on the device, left in the browser.
// Nobody can repair that by hand, so the app has to start anyway.

describe('the stored count of scan attempts', () => {
  test.each(['null', '{}', '[]', '5', '{"attempts":"x"}'])('starts again when it is %s', (stored) => {
    localStorage.setItem('rateLimit_scan', stored);
    expect(ValidationRules.checkRateLimit('scan', 2, 1000)).toMatchObject({ allowed: true, remainingAttempts: 1 });
  });
});

describe('the stored products', () => {
  const open = () =>
    render(
      <AuthProvider>
        <AppContent onShowLogin={vi.fn()} currentScreen="home" setCurrentScreen={vi.fn()} showUpgrade={false} setShowUpgrade={vi.fn()} />
      </AuthProvider>
    );

  test('keep the good ones when others are broken', async () => {
    localStorage.setItem(
      'tulip_saved_products',
      JSON.stringify([null, 'x', { name: 'No barcode' }, { barcode: '12345678', name: 'Plum Jam', brand: 'Orchard' }])
    );
    open();
    expect(await screen.findByRole('button', { name: /plum jam/i })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('tulip_saved_products'))).toHaveLength(1);
  });

  test.each(['{broken', 'null', '{"a":1}'])('are empty when %s is stored', async (stored) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem('tulip_saved_products', stored);
    open();
    expect(await screen.findByRole('button', { name: 'Scan a product' })).toBeInTheDocument();
    expect(localStorage.getItem('tulip_saved_products')).toBeNull();
    vi.restoreAllMocks();
  });
});
