import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Unit tests for pure modules under lib/. No DOM, no browser.
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('.', import.meta.url)) },
  },
  test: {
    environment: 'node',
    // Matches the storage host in lib/site-graph/fixtures.ts.
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://abcdefgh.supabase.co' },
    include: ['lib/**/*.test.ts'],
  },
});
