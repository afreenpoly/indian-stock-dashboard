import { test, expect } from "@playwright/test";
test("company chart switches to weekly RSI", async ({ page }) => {
  await page.goto("/demo/research/EXAMPLE");
  await page.getByLabel("Interval", { exact: true }).selectOption("Weekly");
  await page.getByLabel("Study", { exact: true }).selectOption("RSI");
  await expect(page.locator("canvas").first()).toBeVisible();
  await expect(page.getByText(/Technical indicators · Weekly/)).toBeVisible();
});
