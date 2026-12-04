import { defineConfig, devices } from '@playwright/test';

/**
 * Landscape Technical Office Academy — Playwright End-to-End Test Configuration
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60 * 1000,
  expect: {
    timeout: 10 * 1000,
  },
  fullyParallel: false, // Run sequentially for stateful journey tests
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1, // Single worker avoids database race conditions between roles
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: 'playwright-report/results.json' }],
  ],
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    ignoreHTTPSErrors: process.env.IGNORE_HTTPS_ERRORS === 'true',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15 * 1000,
    navigationTimeout: 30 * 1000,
  },

  projects: [
    {
      name: 'chromium-desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'chromium-mobile',
      testMatch: /.*(public|student|session-expiration).*\.spec\.ts/, // Public, student and session UI also run on mobile
      use: {
        ...devices['Pixel 5'],
      },
    },
  ],
});
