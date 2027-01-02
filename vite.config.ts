import path from 'node:path';

import tailwindcss from '@tailwindcss/vite';
import basicSsl from '@vitejs/plugin-basic-ssl';
import react from '@vitejs/plugin-react';
import { config } from 'dotenv';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => {
  config({ path: path.resolve(import.meta.dirname, '.env'), quiet: true });
  config({
    path: path.resolve(import.meta.dirname, `.env.${mode}`),
    override: true,
    quiet: true,
  });
  const env = loadEnv(mode, import.meta.dirname, '');
  const proxyTarget = env.VITE_DEV_API_PROXY_TARGET ?? 'https://localhost:3001';
  const base = env.VITE_APP_BASE_PATH || '/';

  return {
    base,
    plugins: [react(), tailwindcss(), basicSsl()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          secure: false,
        },
        '/auth': {
          target: proxyTarget,
          changeOrigin: true,
          secure: false,
        },
      },
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
      css: true,
      testTimeout: 10_000,
      maxWorkers: 2,
      coverage: {
        provider: 'v8',
        reporter: ['text', 'html', 'json', 'lcov'],
        include: ['src/**/*.{ts,tsx}'],
        exclude: [
          'node_modules/',
          'src/**/*.test.ts',
          'src/**/*.test.tsx',
          'src/main.tsx',
          'src/test/setup.ts',
        ],
        thresholds: {
          branches: 80,
          functions: 80,
          lines: 80,
          statements: 80,
        },
      },
    },
  };
});
