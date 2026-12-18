import { test, expect } from "@playwright/test";
test("manual holdings obey allocation drill-down", async ({ page }) => {
  await page.goto("/demo/portfolio?filter=Metal");
  await expect(page.getByText(/Gold · Physical gold/)).toBeVisible();
  await expect(page.getByText(/Example Bank · FD/)).toHaveCount(0);
  await page.getByLabel("Filter", { exact: true }).fill("Equity");
  await expect(page.getByText(/Gold · Physical gold/)).toHaveCount(0);
  await expect(page.getByText(/Example Industries · Main/)).toBeVisible();
});
