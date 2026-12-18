import { test, expect } from "@playwright/test";
test("inspects lots and posts a sample entry", async ({ page }) => {
  await page.goto("/demo/portfolio?add=1");
  await page.getByLabel("Investment name").fill("Maple");
  await page.getByLabel("Price per unit").fill("100");
  await page.getByText("Save transaction").click();
  await page.locator("summary").filter({ hasText: "Maple" }).click();
  await expect(page.getByText(/Lot .*100.00/).first()).toBeVisible();
});
