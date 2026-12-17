import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Table names and the activity ARNs for the worker.
if (existsSync("../.env")) process.loadEnvFile("../.env");

// Runs the public pages against the local API on the basera-test table,
// once in light and once in dark.
export default defineConfig({
  testDir: "tests",
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  globalSetup: "./tests/global-setup.ts",
  use: { baseURL: "http://localhost:3000", locale: "en-IN", timezoneId: "Asia/Kolkata" },
  projects: [
    { name: "light", use: { ...devices["Desktop Chrome"], colorScheme: "light" } },
    { name: "dark", use: { ...devices["Desktop Chrome"], colorScheme: "dark" } },
  ],
  webServer: [
    {
      command: "pnpm --dir .. dev:api --test",
      url: "http://localhost:4000/health",
      reuseExistingServer: true,
    },
    { command: "pnpm dev", url: "http://localhost:3000", reuseExistingServer: true },
  ],
});
