import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  // Optional HTTPS for testing on a phone over the LAN.
  // Set VITE_SSL_CERT / VITE_SSL_KEY to the cert/key paths (see .cert/) to enable.
  let https;
  if (env.VITE_SSL_CERT && env.VITE_SSL_KEY) {
    try {
      https = {
        cert: fs.readFileSync(path.resolve(env.VITE_SSL_CERT)),
        key: fs.readFileSync(path.resolve(env.VITE_SSL_KEY)),
      };
    } catch (err) {
      console.warn(`[vite] Could not load HTTPS cert/key: ${err.message}. Falling back to HTTP.`);
    }
  }

  // Backend API target; the dev proxy forwards /api here.
  const apiTarget = env.VITE_API_PROXY_TARGET || 'https://localhost:5001';

  return {
    plugins: [react()],

    server: {
      // 0.0.0.0 so the dev server is reachable from a phone on the same network.
      host: true,
      port: 3000,
      https,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          // Backend uses a self-signed cert in local dev only.
          secure: false,
          headers: { 'ngrok-skip-browser-warning': 'true' },
        },
      },
    },

    build: {
      outDir: 'build',
      sourcemap: true,
    },

    // Reuse the project's existing test setup under Vitest.
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: './src/setupTests.js',
      css: false,
      coverage: {
        provider: 'v8',
        reporter: ['text', 'html'],
        exclude: ['src/reportWebVitals.js', 'src/setupTests.js', '**/*.test.{js,jsx}'],
      },
    },
  };
});
