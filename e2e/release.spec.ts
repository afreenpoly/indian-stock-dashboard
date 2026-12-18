import { test, expect } from "@playwright/test";
test("release checks and fictional screenshots", async ({ page, request }) => {
  test.setTimeout(90000);
  expect((await request.get("/api/health")).ok()).toBe(true);
  expect((await request.get("/api/ready")).status()).toBe(503);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.name));
  for (const width of [360, 1366]) {
    await page.setViewportSize({ width, height: width === 360 ? 800 : 960 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const [name, path] of [
      ["overview", "/demo"],
      ["portfolio", "/demo/portfolio"],
      ["research", "/demo/research/EXAMPLE"],
      ["watchlist", "/demo/watchlist"],
    ]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      if (name === "research")
        await expect(page.locator("canvas").first()).toBeVisible();
      if (name === "overview")
        await expect(page.locator(".recharts-surface").first()).toBeVisible();
      await page.keyboard.press("Tab");
      expect(
        await page.evaluate(() => document.activeElement !== document.body),
      ).toBe(true);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        name + " viewport",
      ).toBeLessThanOrEqual(width);
      await page.getByRole("heading", { level: 1 }).click();
      if (process.env.CAPTURE === "1")
        await page.screenshot({
          path: "docs/screens/" + name + "-" + width + ".png",
          animations: "disabled",
        });
    }
  }
  expect(errors).toEqual([]);
});
test("FD can be saved without trading questionnaire", async ({ page }) => {
  await page.goto("/demo/portfolio");
  await page.getByRole("button", { name: "Add FD or other asset" }).click();
  await page.getByLabel("Name or contract").fill("Training FD");
  await page.getByLabel("Start date").fill("2025-01-01");
  await page.getByLabel("Valuation date").fill("2025-04-01");
  await page.getByLabel("Cost or principal").fill("100000");
  await page.getByLabel("Maturity, lock-in or expiry").fill("2026-01-01");
  await page.getByLabel("Annual rate").fill("8");
  await page.getByText("Save asset").click();
  await page.getByText(/Training FD · FD/).click();
  await expect(page.getByText(/Projected maturity ₹1,08,243.22/)).toBeVisible();
});
