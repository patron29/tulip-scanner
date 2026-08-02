// Suppress the benign "ResizeObserver loop limit exceeded" error that some
// browsers emit. It is harmless and only adds console noise. Registered before
// imports so it catches errors during initial render.
const resizeObserverError = (e) => {
  const msg = e.message || e.error?.message;
  if (msg?.includes?.('ResizeObserver loop')) {
    e.stopImmediatePropagation?.();
    e.preventDefault?.();
    return true;
  }
};
window.addEventListener('error', resizeObserverError, true);

import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './index.css';
import App from './App';

// Register the service worker (auto-updates on new deploys). No-op in dev.
registerSW({ immediate: true });

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
