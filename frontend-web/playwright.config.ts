import { defineConfig, devices } from "@playwright/test";

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  timeout: 60000,
  expect: {
    timeout: 10000,
  },
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  workers: process.env.CI ? 2 : 4,
  reporter: "html",
  use: {
    baseURL: process.env.PLAYWRIGHT_TEST_BASE_URL || "http://localhost:4000",
    trace: "on-first-retry",
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],

  /*
   * Build a production server so page.route() handlers in tests can intercept
   * real HTTP calls to NEXT_PUBLIC_API_BASE_URL.
   */
  webServer: process.env.PLAYWRIGHT_TEST_BASE_URL
    ? undefined
    : {
        command: "node -e \"try{require('fs').unlinkSync('.next/lock')}catch(e){}\" && npm run build && npm run start",
        url: "http://localhost:4000",
        reuseExistingServer: !process.env.CI,
        timeout: 360_000,
        env: {
          NEXT_PUBLIC_API_BASE_URL: "http://localhost:3000",
        },
      },
});
