import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const shot = (page: Page, name: string, theme: string) =>
  page.screenshot({ path: `tests/screens/${name}-${theme}.png`, fullPage: true });

async function reportedPeople(page: Page): Promise<number> {
  const line = page.getByTestId("reports-tonight");
  await expect(line).toBeVisible();
  const people = page.getByTestId("reported-people");
  return (await people.count()) === 0 ? 0 : Number(await people.textContent());
}

async function noAxeViolations(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .exclude(".maplibregl-canvas-container")
    .analyze();
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
}

test("tonight shows free beds, the cold check and plays Hindi audio", async ({ page }, info) => {
  await page.goto("/tonight");
  await expect(page.getByTestId("free-beds-total")).toHaveText(/^\d+$/);
  await expect(page.getByTestId("cold-check")).toContainText("Safdarjung tonight");
  await expect(page.getByTestId("shelter-row")).toHaveCount(5);
  await expect(page.getByTestId("live-clock")).toContainText("IST");

  await page.getByRole("button", { name: /Listen in Hindi/ }).click();
  const audio = page.getByTestId("hindi-audio");
  await expect
    .poll(() => audio.evaluate((el: HTMLAudioElement) => !el.paused && el.currentTime > 0))
    .toBe(true);
  await audio.evaluate((el: HTMLAudioElement) => el.pause());

  await noAxeViolations(page);
  await shot(page, "tonight", info.project.name);
});

test("a report with a landmark note is counted on tonight", async ({ page }, info) => {
  await page.goto("/tonight");
  const before = await reportedPeople(page);

  await page.getByRole("link", { name: /Report someone outside/ }).click();
  await expect(page).toHaveURL(/\/report/);
  const send = page.getByRole("button", { name: /Send report/ });
  await expect(send).toBeEnabled();
  await expect(page.getByTestId("pin-rounded")).toHaveText(/\d+\.\d{2}, \d+\.\d{2}$/);

  await page.getByRole("button", { name: "One more person" }).click();
  await expect(page.getByTestId("people")).toHaveText("2");
  await page.getByLabel(/Landmark/).fill("under the flyover pillar near gate 2");
  // Let the map tiles finish before the screenshot.
  await expect(page.getByTestId("report-map")).toHaveAttribute("data-idle", "true");
  await noAxeViolations(page);
  await shot(page, "report", info.project.name);

  await send.click();
  await expect(page.getByTestId("report-sent")).toContainText("Sent.");
  await shot(page, "report-sent", info.project.name);

  await page.getByRole("link", { name: "Back to tonight" }).click();
  await expect.poll(() => reportedPeople(page)).toBe(before + 2);
});

test("the report form refuses a phone number in the landmark", async ({ page }) => {
  await page.goto("/report");
  await expect(page.getByRole("button", { name: /Send report/ })).toBeEnabled();
  await page.getByLabel(/Landmark/).fill("call 98765 43210");
  await page.getByRole("button", { name: /Send report/ }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Take the phone number" })).toBeVisible();
});
