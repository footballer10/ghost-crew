import { defineConfig } from 'vitest/config';
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 1500, assetsInlineLimit: 2048 }, test: { testTimeout: 60000, include: ['tests/**/*.test.ts'] } });
