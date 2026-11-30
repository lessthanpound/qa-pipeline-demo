import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // tests/ui and tests/api are Playwright specs - they only run under `playwright test`
    exclude: [...configDefaults.exclude, 'tests/ui/**', 'tests/api/**'],
    include: ['unit/**/*.test.ts'],
  },
});
