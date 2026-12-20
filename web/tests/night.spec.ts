import { devices, expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { fileReport, resetNight } from "./table";

test.describe.configure({ mode: "serial" });
test.setTimeout(240_000);

const SHELTER = "210";

const shot = (page: Page, name: string, theme: string, fullPage = true) =>
  page.screenshot({ path: `tests/screens/${name}-${theme}.png`, fullPage });

// Map tiles finish loading before a control room screenshot.
const mapReady = (page: Page) =>
  expect(page.locator('[data-testid="map-panel"] [data-idle="true"]')).toHaveCount(1, {
    timeout: 30_000,
  });

async function axe(page: Page) {
  // Let the entry animation finish, or half faded text reads as low contrast.
  await page.waitForTimeout(700);
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .exclude(".maplibregl-canvas-container")
    .exclude(".maplibregl-marker")
    .analyze();
  expect(
    r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
  ).toEqual([]);
}

async function signIn(page: Page, role: "Officer" | "Crew" | "Caretaker") {
  await page.goto("/signin");
  // Wait until the page is interactive, or the click can land before React does.
  const group = page.locator('[role="group"][aria-label="Try a role"][data-ready="true"]');
  await group.getByRole("button", { name: role }).click();
  await expect(page).toHaveURL(
    role === "Officer" ? /control/ : role === "Crew" ? /crew/ : /shelter/,
  );
}

test("one night through officer, crew and caretaker", async ({ browser }, info) => {
  const theme = info.project.name;
  const colorScheme = theme === "dark" ? "dark" : "light";
  await resetNight(SHELTER);
  const tag = `${theme}-${Date.now()}`;
  await fileReport(`${tag}-a`, 28.66762, 77.22796, 1, "near the ISBT exit gate");
  await fileReport(`${tag}-b`, 28.65072, 77.23341, 1, "steps of gate 1");
  await fileReport(`${tag}-c`, 28.64306, 77.21971, 2, "Paharganj side entry");

  const desk = await browser.newContext({
    ...devices["Desktop Chrome"],
    viewport: { width: 1440, height: 900 },
    colorScheme,
  });
  const phone = await browser.newContext({ ...devices["Pixel 7"], colorScheme });
  const officer = await desk.newPage();
  const p = await phone.newPage();

  // 22:00 at the shelter: the caretaker sets tonight's free beds.
  await signIn(p, "Caretaker");
  await expect(p.getByTestId("free-beds-entry")).toBeVisible();
  await axe(p);
  await shot(p, "shelter-entry", theme);
  await p.getByLabel("Tonight's free beds").fill("10");
  await p.getByRole("button", { name: /Save free beds/ }).click();
  await expect(p.getByTestId("shelter-free-beds")).toHaveText("10");
  await expect(p.getByText("LIVE", { exact: true }).first()).toBeVisible();

  // The officer starts a demo run and approves the plan.
  await signIn(officer, "Officer");
  await expect(officer.getByTestId("start-run")).toBeVisible();
  await officer.getByLabel("Severity for this simulated night").selectOption("mild");
  await officer.getByLabel("Vans out tonight").selectOption("1");
  await officer.getByRole("button", { name: "Start night run" }).click();
  await expect(officer.getByTestId("plan-card")).toBeVisible({ timeout: 60_000 });
  await expect(officer.getByTestId("demo-banner")).toBeAttached();
  await expect(officer.getByTestId("map-panel")).toBeVisible();
  await mapReady(officer);
  await axe(officer);
  await shot(officer, "control-plan", theme);
  await officer.getByRole("button", { name: "Approve plan" }).click();

  // The crew accepts and picks up the first stop.
  await signIn(p, "Crew");
  await p.getByRole("button", { name: /Accept run/ }).click({ timeout: 30_000 });
  await expect(p.getByTestId("crew-decisions")).toBeVisible({ timeout: 30_000 });
  await expect(p.getByTestId("landmark-note").first()).toBeVisible();
  // Only the stop the crew is at has a current step. Later stops wait.
  await expect(
    p.locator('[data-testid="crew-stop"][data-stop="1.2"]').getByText("now", { exact: true }),
  ).toHaveCount(0);
  // Demo reports keep their SIMULATED tag on the crew's exact pin.
  await expect(
    p.locator('[data-testid="crew-stop"][data-stop="1.1"]').getByText("SIMULATED", { exact: true }),
  ).toBeVisible();
  // The briefing is checked by code and plays in Hindi. While Bedrock is not
  // reachable from this account, the template briefing stands in.
  const briefing = p.getByTestId("briefing-card");
  await expect(briefing).toBeVisible({ timeout: 30_000 });
  await expect(p.getByTestId("briefing-text")).toContainText("वैन 1 की आज रात की ब्रीफ़िंग");
  await expect(p.getByTestId("briefing-text")).not.toContainText("2 बजे");
  const source = await briefing.getAttribute("data-source");
  await expect(
    briefing.getByText(source === "model" ? "AI WRITTEN" : "SIMULATED", { exact: true }),
  ).toBeVisible();
  // The template note is for screen readers only.
  if (source === "model") await expect(p.getByTestId("briefing-checked")).toBeVisible();
  else await expect(p.getByTestId("briefing-template")).toBeAttached();
  await briefing.getByRole("button", { name: /Play briefing/ }).click();
  const audio = p.getByTestId("briefing-audio");
  await expect
    .poll(() => audio.evaluate((el: HTMLAudioElement) => !el.paused && el.currentTime > 0), {
      timeout: 15_000,
    })
    .toBe(true);
  await audio.evaluate((el: HTMLAudioElement) => el.pause());
  await axe(p);
  await shot(p, "crew", theme);
  await p.getByRole("button", { name: /Picked up/ }).click();

  // On the way, the shelter sees who is coming. It has nothing to confirm.
  await signIn(p, "Caretaker");
  await expect(p.getByTestId("arrival")).toBeVisible({ timeout: 30_000 });
  await expect(p.getByRole("button", { name: /Bed given/ })).toHaveCount(0);
  await axe(p);
  await shot(p, "shelter-arrival", theme);

  // The crew drops them at the shelter, which takes one free bed.
  await signIn(p, "Crew");
  await expect(p.getByTestId("drop-decisions")).toBeVisible({ timeout: 30_000 });
  await p.getByRole("button", { name: /Dropped at shelter/ }).click();
  await signIn(p, "Caretaker");
  await expect(p.getByTestId("shelter-free-beds")).toHaveText("9", { timeout: 15_000 });
  await expect(p.getByTestId("arrived")).toBeVisible();

  // Stop 2 refuses with a reason. Stop 3 needs a doctor.
  await signIn(p, "Crew");
  await expect(p.locator('[data-testid="crew-stop"][data-stop="1.1"]')).toHaveAttribute(
    "data-state",
    "sheltered",
  );
  await p.getByRole("button", { name: /Refused, blanket given/ }).click({ timeout: 30_000 });
  await p
    .getByTestId("refusal-reasons")
    .getByRole("button", { name: /Family/ })
    .click();
  await expect(p.locator('[data-testid="crew-stop"][data-stop="1.2"]')).toHaveAttribute(
    "data-state",
    "refused",
    { timeout: 15_000 },
  );
  await p.getByRole("button", { name: /Needs a doctor/ }).click({ timeout: 30_000 });
  const handoff = p.getByTestId("medical-handoff");
  await expect(handoff.getByRole("link", { name: /Call 112/ })).toHaveAttribute("href", "tel:112");
  await shot(p, "crew-medical", theme, false);
  await handoff.getByRole("button", { name: "Back to the run" }).click();
  await expect(p.locator('[data-testid="crew-stop"][data-stop="1.3"]')).toHaveAttribute(
    "data-state",
    "medical",
    { timeout: 15_000 },
  );

  // The night closes with the tally, folded under the previous run until the
  // officer opens it. A medical handoff is never sheltered.
  const previous = officer.getByTestId("previous-run");
  await expect(previous).toBeVisible({ timeout: 60_000 });
  await previous.getByRole("button", { expanded: false }).click();
  await expect(officer.getByTestId("tally-card")).toBeVisible();
  await expect(officer.getByTestId("tally-sheltered")).toHaveText("1");
  await expect(officer.getByTestId("tally-refused")).toHaveText("1");
  await expect(officer.getByTestId("tally-medical")).toHaveText("2");
  await expect(officer.getByTestId("tally-escalated")).toHaveText("0");
  await expect(
    officer.getByTestId("register-row").filter({ has: officer.locator("text=Medical handoff") }),
  ).toHaveCount(1);
  await mapReady(officer);
  await axe(officer);
  await shot(officer, "control-closed", theme);

  // The closed night opens its replay and morning view.
  await officer.getByRole("link", { name: "Morning view and replay" }).click();
  await expect(officer.getByTestId("step-log").getByText("Medical handoff").first()).toBeVisible({
    timeout: 30_000,
  });
  await expect(officer.getByTestId("step-log").getByText("Refused, family").first()).toBeVisible();
  await expect(officer.getByTestId("hotspot-table")).toContainText("Family");

  await desk.close();
  await phone.close();
});

test("a team link signs in on its own, with no role picker in the way", async ({ page }, info) => {
  await page.goto("/control");
  await expect(page.getByTestId("live-clock")).toBeVisible();
  await expect(page.getByRole("group", { name: "Try a role" })).toHaveCount(0);
  await expect(page).toHaveURL(/control/);
  await page.goto("/about");
  await axe(page);
  await shot(page, "about", info.project.name);
});
