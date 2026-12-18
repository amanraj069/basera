import { execSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe.configure({ mode: "serial" });
test.setTimeout(300_000);

const API = "http://localhost:4000";
const MARK = "test-results/severe-night-done";

// One severe demo night per test run gives a replay with a 2 AM revisit,
// a medical handoff and an escalation. Both themes replay the same night.
test.beforeAll(() => {
  if (existsSync(MARK)) return;
  execSync("pnpm --dir .. demo:night --severe", { stdio: "pipe", timeout: 280_000 });
  mkdirSync("test-results", { recursive: true });
  writeFileSync(MARK, "ok");
});

async function axe(page: Page) {
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .exclude(".maplibregl-canvas-container")
    .exclude(".maplibregl-marker")
    .analyze();
  expect(
    r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
  ).toEqual([]);
}

test("the replay shows every step with its time and tag, then the morning view", async ({
  page,
  request,
}, info) => {
  const theme = info.project.name;
  const { replays } = (await (await request.get(`${API}/replays`)).json()) as {
    replays: { night: string; runId: string; tag: string }[];
  };
  const severe = replays.find((r) => r.runId.startsWith("demo-severe-"))!;
  expect(severe.tag).toBe("SIMULATED");

  await page.goto(`/night?date=${severe.night}&run=${severe.runId}`);
  await expect(page.getByTestId("demo-banner")).toBeAttached();
  const log = page.getByTestId("step-log");
  await expect(log.locator("li").first()).toBeVisible({ timeout: 30_000 });

  // Every step has a time and a tag.
  const rows = log.locator("li");
  const n = await rows.count();
  expect(n).toBeGreaterThan(10);
  for (let i = 0; i < n; i++) {
    await expect(rows.nth(i)).toContainText(/\d{2}:\d{2}/);
    await expect(rows.nth(i)).toContainText("SIMULATED");
  }
  for (const words of [
    "Bed given, sheltered",
    "Refused, theft fear",
    "Revisit queued",
    "revisit Refused, belongings",
    "Medical handoff",
    "Escalated",
  ]) {
    await expect(log.getByText(words, { exact: false }).first()).toBeVisible();
  }

  // The morning view: refusal hotspots by area and reason, then the tally.
  const morning = page.getByTestId("morning-view");
  const hotspots = morning.getByTestId("hotspot-row");
  await expect(hotspots).toHaveCount(2);
  await expect(morning.getByTestId("hotspot-table")).toContainText("Theft fear");
  await expect(morning.getByTestId("hotspot-table")).toContainText("Belongings");
  await expect(morning.getByTestId("tally-sheltered")).toHaveText("2");
  await expect(morning.getByTestId("tally-medical")).toHaveText("3");

  await expect(page.locator('[data-testid="map-panel"] [data-idle="true"]')).toHaveCount(1, {
    timeout: 30_000,
  });
  await axe(page);
  await page.screenshot({ path: `tests/screens/replay-${theme}.png`, fullPage: true });

  // Scrubbing back to the start shows the night before anything happened.
  await page.getByTestId("scrubber").fill("0");
  await expect(page.getByTestId("current-step")).toHaveText("Before the first step", {
    useInnerText: true,
  });
  await expect(page.getByText("Stops appear once the plan is built.")).toBeVisible();
  await page.getByRole("button", { name: "Next step" }).click();
  await expect(page.getByTestId("current-step")).toContainText("Planned");
  await expect(page.getByTestId("register-row").first()).toBeVisible();
});

test("the home page plays the newest saved night, in English or Hindi", async ({ page }, info) => {
  await page.goto("/");
  // The headline is revealed word by word. Its accessible name is the whole line.
  const english = page.getByRole("heading", {
    level: 1,
    name: /Find the free bed\s*before the cold\s*finds them\./,
  });
  await expect(english).toBeVisible();
  // The playback ends on the saved outcome: a medical handoff never counts as sheltered.
  const tally = page.getByTestId("replay-card-tally");
  await expect(tally).toContainText(
    "2 people inside. Medical handoff 3, not counted as sheltered.",
    {
      timeout: 60_000,
    },
  );
  await expect(page.locator('[data-testid="replay-card-row"][data-state="escalated"]')).toHaveCount(
    1,
  );
  await expect(page.getByTestId("replay-card")).toContainText("SIMULATED");
  await axe(page);
  await page.screenshot({ path: `tests/screens/home-${info.project.name}.png`, fullPage: true });

  // One language at a time: Hindi replaces the English, it never sits beside it.
  await page.getByTestId("lang-toggle").getByRole("button", { name: "हिंदी" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(
    page.getByRole("heading", { level: 1, name: /खाली बिस्तर ढूँढिए,\s*ठंड के पहुँचने\s*से पहले।/ }),
  ).toBeVisible();
  await expect(english).toHaveCount(0);
  await expect(tally).toHaveText("2 लोग अंदर। मेडिकल मदद 3, आश्रय में नहीं गिने गए।", {
    useInnerText: true,
  });
  await axe(page);
  await page.screenshot({ path: `tests/screens/home-hi-${info.project.name}.png`, fullPage: true });

  // The pick is remembered on the next page.
  await page.goto("/tonight");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("आज रात के खाली बिस्तर", {
    useInnerText: true,
  });
});

test("a night with no saved run says so", async ({ page }) => {
  await page.goto("/night?date=2026-11-01");
  await expect(page.getByText("No night run was saved for")).toBeVisible();
  await axe(page);
});
