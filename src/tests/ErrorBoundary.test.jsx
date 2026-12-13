import React from 'react';
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import ErrorBoundary from '../components/ErrorBoundary';

const Bomb = ({ message }) => {
  throw new Error(message);
};

describe('ErrorBoundary', () => {
  beforeEach(() => {
    sessionStorage.clear();
    // React logs caught errors; keep test output clean
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('renders children when nothing throws', () => {
    render(
      <ErrorBoundary>
        <p>all good</p>
      </ErrorBoundary>
    );
    expect(screen.getByText('all good')).toBeInTheDocument();
  });

  test('shows the generic error screen for ordinary errors', () => {
    render(
      <ErrorBoundary>
        <Bomb message="boom" />
      </ErrorBoundary>
    );
    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });

  test('shows the connection-problem screen for chunk-load errors after the one automatic reload was already used', () => {
    // Simulate: this session already auto-reloaded once for a chunk failure
    sessionStorage.setItem('tulip_chunk_reload', '1');

    render(
      <ErrorBoundary>
        <Bomb message="Failed to fetch dynamically imported module: /assets/Chunk-abc.js" />
      </ErrorBoundary>
    );

    expect(screen.getByText(/connection problem/i)).toBeInTheDocument();
    expect(screen.getByText(/couldn't load part of the app/i)).toBeInTheDocument();
  });
});
