import { devices, expect, test, type BrowserContext, type Page } from "@playwright/test";
import { askFor, resetBlankets } from "./table";

test.describe.configure({ mode: "serial" });
test.setTimeout(180_000);

const API = process.env.E2E_API_URL ?? "http://localhost:4000";
// Lets the test use an API on another port when 4000 is taken.
async function useApi(ctx: BrowserContext) {
  const other = process.env.E2E_API;
  if (other)
    await ctx.route(`${API}/**`, (r) => r.continue({ url: r.request().url().replace(API, other) }));
}

// Signs in with a ready made account, the way the role buttons do.
async function signInAs(page: Page, user: string, to: string) {
  await page.goto("/signin");
  await page.evaluate(
    async ([api, user]) => {
      const res = await fetch(`${api}/demo/session`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ user }),
      });
      sessionStorage.setItem("basera-session", JSON.stringify(await res.json()));
    },
    [API, user],
  );
  await page.goto(to);
}

const bundle = (page: Page, text: string) =>
  page.getByTestId("bundle").filter({ hasText: text }).first();

test("two volunteers, one bundle, and an ask that drops on the way", async ({ browser }, info) => {
  const colorScheme = info.project.name === "dark" ? "dark" : "light";
  await resetBlankets();
  const phone = { ...devices["Pixel 7"], colorScheme } as const;
  const desk = { ...devices["Desktop Chrome"], colorScheme } as const;
  const open = async (options: Parameters<typeof browser.newContext>[0]) => {
    const ctx = await browser.newContext(options);
    await useApi(ctx);
    return ctx.newPage();
  };
  const v1 = await open(phone);
  const v2 = await open(phone);
  const caretaker = await open(phone);
  const visitor = await open(desk);

  // The caretaker of shelter 210 asks for 10 blankets.
  await signInAs(caretaker, "caretaker1", "/shelter");
  const entry = caretaker.getByTestId("free-beds-entry");
  const ask = caretaker.getByTestId("ask-blanket");
  await expect(entry.or(ask)).toBeVisible();
  if (await entry.isVisible()) {
    await caretaker.getByLabel("Tonight's free beds").fill("10");
    await caretaker.getByRole("button", { name: /Save free beds/ }).click();
  }
  await ask.getByRole("button", { name: "Blankets, more" }).click();
  await ask.getByRole("button", { name: "Blankets, more" }).click();
  // One save button covers blankets and jackets. It rests once nothing is changed.
  await caretaker.getByTestId("ask-save").click();
  await expect(caretaker.getByTestId("ask-save")).toBeDisabled();

  // Both volunteers tap Claim on the same bundle of 10 at the same moment.
  await Promise.all([
    signInAs(v1, "volunteer1", "/volunteer"),
    signInAs(v2, "volunteer2", "/volunteer"),
  ]);
  const claim = (p: Page) => bundle(p, "10 blankets").getByRole("button", { name: "Claim" });
  await expect(claim(v1)).toBeVisible();
  await expect(claim(v2)).toBeVisible();
  await Promise.all([claim(v1).click(), claim(v2).click()]);

  // Exactly one holds it. The other is told, and holds nothing.
  await expect
    .poll(async () => (await v1.getByTestId("run").count()) + (await v2.getByTestId("run").count()))
    .toBe(1);
  const won = (await v1.getByTestId("run").count()) === 1 ? v1 : v2;
  const lost = won === v1 ? v2 : v1;
  await expect(lost.getByText("Someone just claimed this one. Pick another.")).toBeVisible();
  await expect(lost.getByTestId("run")).toHaveCount(0);
  await won.screenshot({ path: `tests/screens/blankets-run-${info.project.name}.png` });

  // The winner counts and picks up.
  await won.getByRole("button", { name: "I picked up 10" }).click();
  await expect(won.getByTestId("run")).toHaveAttribute("data-status", "PICKED_UP");
  const first = await won.getByTestId("drop-name").innerText();

  // Another shelter asks, then the first one drops its ask to zero.
  const second = await askFor("161", 40);
  await ask.getByRole("button", { name: "Blankets, fewer" }).click();
  await ask.getByRole("button", { name: "Blankets, fewer" }).click();
  await ask.getByRole("button", { name: "Save" }).click();
  await expect(caretaker.getByText(/has been sent to another shelter/)).toBeVisible();

  // The volunteer sees the new shelter and drops the bundle there.
  await expect(won.getByText(/The shelter changed/)).toBeVisible();
  await expect(won.getByTestId("drop-name")).toHaveText(second);
  expect(second).not.toBe(first);
  await won.getByRole("button", { name: "I dropped it at the shelter" }).click();
  await expect(won.getByTestId("run")).toHaveCount(0);

  // Signed out, the board shows the same numbers.
  await visitor.goto("/blankets");
  await expect(visitor.getByTestId("total-delivered-tonight")).toHaveText("10");
  await expect(visitor.getByTestId("total-on-the-way")).toHaveText("0");
  const row = visitor.getByTestId("needs").locator("li").filter({ hasText: second });
  await expect(row).toContainText(/10 of.* 40 blankets/);
  await expect(visitor.getByTestId("demo-banner")).toBeAttached();
  await visitor.screenshot({
    path: `tests/screens/blankets-board-${info.project.name}.png`,
    fullPage: true,
  });
});
