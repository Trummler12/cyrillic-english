import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  reporter: 'list',
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' }, testIgnore: 'firefox-extension.spec.ts' },
    // Playwright cannot load extensions into Firefox. Mostly the page layer runs there, and one test loads the extension by itself.
    { name: 'firefox', use: { browserName: 'firefox' }, testIgnore: '**/extension.spec.ts' },
  ],
});
