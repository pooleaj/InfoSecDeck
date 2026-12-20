// Playwright config for InfoSecDeck smoke tests.
// Starts a static server and points tests at it. No build step — just serves the repo.
const { defineConfig, devices } = require('@playwright/test');

const PORT = process.env.PORT || 3000;
const baseURL = process.env.BASE_URL || `http://localhost:${PORT}`;

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['html', { open: 'never' }], ['list']] : 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Only spin up our own server when not pointing at a remote BASE_URL.
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `npx serve -l ${PORT} .`,
        url: baseURL,
        timeout: 60_000,
        reuseExistingServer: !process.env.CI,
      },
});
