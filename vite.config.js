import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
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

  // The dev proxy forwards /api here. Same default port as server/server.js.
  const apiTarget = env.VITE_API_PROXY_TARGET || 'http://localhost:5001';

  return {
    plugins: [
      react(),
      // Service worker: precaches the app shell so the installed PWA works
      // offline and stale chunks are replaced promptly after each deploy.
      VitePWA({
        registerType: 'autoUpdate',
        // public/manifest.json is the source of truth; don't generate one.
        manifest: false,
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,json,webmanifest,woff2}'],
          // Never serve the SPA shell for API calls
          navigateFallbackDenylist: [/^\/api\//],
        },
      }),
    ],

    server: {
      // 0.0.0.0 so the dev server is reachable from a phone on the same network.
      host: true,
      port: 3000,
      https,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          // Accept a self-signed cert if the target is https (local dev only).
          secure: false,
          headers: { 'ngrok-skip-browser-warning': 'true' },
        },
      },
    },

    build: {
      outDir: 'build',
      // No source maps in production artifacts: they ship the full original
      // source. Set VITE_SOURCEMAP=true locally to debug a prod build.
      sourcemap: env.VITE_SOURCEMAP === 'true',
    },

    // Reuse the project's existing test setup under Vitest.
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: './src/setupTests.js',
      // Frontend suite only — backend tests run under Jest (npm run test:api).
      include: ['src/**/*.test.{js,jsx}'],
      css: false,
      coverage: {
        provider: 'v8',
        reporter: ['text', 'html'],
        // Every source file counts, also one that no test imports.
        include: ['src/**/*.{js,jsx}'],
        exclude: ['src/setupTests.js', '**/*.test.{js,jsx}'],
        // Just below what the tests reach, so coverage cannot slip unseen.
        thresholds: { statements: 97, branches: 95, functions: 97, lines: 97 },
      },
    },
  };
});
