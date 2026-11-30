import { defineConfig } from 'vitest/config';

// Pact contract tests in tests/contract. Kept apart from unit/ because the provider side
// needs the docker containers running. Playwright ignores this folder (it only reads
// tests/ui, tests/api and tests/docker). Run with `npm run test:contract:consumer` / `:provider`.
export default defineConfig({
  test: {
    include: ['tests/contract/**/*.test.ts'],
    testTimeout: 30_000, // provider verification replays every interaction over HTTP
    fileParallelism: false, // Pact's mock servers and verifier shouldn't overlap
  },
});
