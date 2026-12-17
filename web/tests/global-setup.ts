import { execSync, spawn } from "node:child_process";

// Fresh test table before each run: no old reports, no rate counters. Starts
// the laptop worker so the night workflow can move, and stops it after.
export default function globalSetup() {
  execSync("pnpm --dir .. seed:test", { stdio: "inherit" });
  const worker = spawn("pnpm", ["--dir", "..", "worker"], { stdio: "ignore", detached: true });
  return () => {
    if (worker.pid) process.kill(-worker.pid);
  };
}
