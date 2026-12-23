import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  reporter: 'list',
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    // Playwright cannot load extensions into Firefox, so only the page layer runs there.
    { name: 'firefox', use: { browserName: 'firefox' }, testIgnore: 'extension.spec.ts' },
  ],
});
