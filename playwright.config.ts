import { defineConfig, devices } from "@playwright/test";

const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:3001";
const AUTH_STATE = "tests/e2e/.auth/state.json";
const AUTH_STATE_DARK = "tests/e2e/.auth/state-dark.json";

// Browser tests: the critical paths (sign in, dashboard, catalogue, orders, POS), a phone check and a
// smoke run over every route of the app. The dev server is started automatically; set E2E_BASE_URL to
// point at an already running one.
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // the HTML report is only produced on the CI, where it is uploaded as an artifact
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  timeout: 60_000,
  expect: { timeout: 30_000 },
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    actionTimeout: 20_000,
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "chromium",
      testIgnore: /(\.setup\.ts|mobile\.spec\.ts|smoke\.spec\.ts)/,
      use: { browserName: "chromium", viewport: { width: 1440, height: 900 }, storageState: AUTH_STATE },
      dependencies: ["setup"],
    },
    {
      name: "mobile",
      testMatch: /mobile\.spec\.ts/,
      use: { ...devices["Pixel 5"], browserName: "chromium", storageState: AUTH_STATE },
      dependencies: ["setup"],
    },
    {
      // every route of the app, on a desktop screen in the light theme
      name: "smoke-desktop",
      testMatch: /smoke\.spec\.ts/,
      use: { browserName: "chromium", viewport: { width: 1280, height: 800 }, storageState: AUTH_STATE },
      dependencies: ["setup"],
    },
    {
      // every route of the app, on a phone screen in the dark theme
      name: "smoke-mobile",
      testMatch: /smoke\.spec\.ts/,
      use: {
        browserName: "chromium",
        viewport: { width: 375, height: 667 },
        isMobile: true,
        hasTouch: true,
        storageState: AUTH_STATE_DARK,
      },
      dependencies: ["setup"],
    },
  ],
  webServer: {
    command: "npm run dev",
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
