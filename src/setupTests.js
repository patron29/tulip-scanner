// src/setupTests.js
import '@testing-library/jest-dom';

// Suppress ResizeObserver error in development
window.addEventListener('error', (e) => {
  if (e.message?.includes('ResizeObserver loop')) {
    e.stopPropagation();
    e.preventDefault();
  }
});

// jsdom provides a real, working localStorage implementation. Clear it before
// each test so state never leaks between tests.
beforeEach(() => {
  localStorage.clear();
});