import { execSync } from "node:child_process";

// Fresh test table before each run: no old reports, no rate counters.
export default function globalSetup() {
  execSync("pnpm --dir .. seed:test", { stdio: "inherit" });
}
