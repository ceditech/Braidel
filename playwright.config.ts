import { defineConfig, devices } from "@playwright/test";

// Set SMOKE_BASE_URL to test a deployed site; otherwise the local app is used.
const remote = process.env.SMOKE_BASE_URL;
const baseURL = remote || "http://localhost:3003";

export default defineConfig({
  testDir: "tests/smoke",
  // The dev server compiles each page on first visit.
  timeout: 90_000,
  expect: { timeout: 30_000 },
  workers: 2,
  reporter: "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: remote
    ? undefined
    : { command: "npm run dev", url: baseURL, reuseExistingServer: true, timeout: 120_000 },
});
