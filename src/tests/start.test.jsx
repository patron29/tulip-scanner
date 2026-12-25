import { test, expect, vi, beforeAll, afterAll } from 'vitest';
import { act, screen } from '@testing-library/react';

const registerSW = vi.hoisted(() => vi.fn());
vi.mock('virtual:pwa-register', () => ({ registerSW }));
vi.mock('../App', () => ({ default: () => <p>The app</p> }));

beforeAll(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  document.body.innerHTML = '<div id="root"></div>';
  await act(() => import('../index'));
});
afterAll(() => {
  document.body.innerHTML = '';
});

test('puts the app on the page and keeps it up to date', () => {
  expect(screen.getByText('The app')).toBeInTheDocument();
  expect(registerSW).toHaveBeenCalledWith({ immediate: true });
});

const report = (init) => {
  const event = new ErrorEvent('error', { cancelable: true, ...init });
  const later = vi.fn();
  window.addEventListener('error', later);
  window.dispatchEvent(event);
  window.removeEventListener('error', later);
  return { hidden: event.defaultPrevented, heard: later.mock.calls.length > 0 };
};

test('hides the harmless ResizeObserver error, and no other', () => {
  expect(report({ message: 'ResizeObserver loop limit exceeded' })).toEqual({ hidden: true, heard: false });
  expect(report({ error: new Error('ResizeObserver loop limit exceeded') })).toEqual({ hidden: true, heard: false });
  expect(report({ message: 'A real problem' })).toEqual({ hidden: false, heard: true });
});
