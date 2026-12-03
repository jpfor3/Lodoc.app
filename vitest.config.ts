import path from 'node:path'
import { defineConfig } from 'vitest/config'

// Unit tests for the pure helpers (board geometry, history, clipboard…). Only the "@" alias of the app's config is
// needed; the app's plugins (service worker, changelog, Tailwind) have nothing to do with these tests.
export default defineConfig({
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
  test: { include: ['src/**/*.test.ts'] },
})
