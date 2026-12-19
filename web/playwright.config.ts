import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Table names and the activity ARNs for the worker.
if (existsSync("../.env")) process.loadEnvFile("../.env");

// A second copy can run beside the dev servers: set E2E_BASE_URL and E2E_API_URL.
const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const API = process.env.E2E_API_URL ?? "http://localhost:4000";

// Runs the public pages against the local API on the basera-test table,
// once in light and once in dark.
export default defineConfig({
  testDir: "tests",
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  globalSetup: "./tests/global-setup.ts",
  use: { baseURL: BASE, locale: "en-IN", timezoneId: "Asia/Kolkata" },
  projects: [
    { name: "light", use: { ...devices["Desktop Chrome"], colorScheme: "light" } },
    { name: "dark", use: { ...devices["Desktop Chrome"], colorScheme: "dark" } },
  ],
  webServer: [
    {
      command: "pnpm --dir .. dev:api --test",
      url: `${API}/health`,
      reuseExistingServer: true,
    },
    { command: "pnpm dev", url: BASE, reuseExistingServer: true },
  ],
});
