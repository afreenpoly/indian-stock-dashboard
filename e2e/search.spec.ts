import { test, expect } from "@playwright/test";
test("both exchange listings share a page", async ({ page }) => {
  await page.goto("/demo");
  await page.getByRole("textbox").first().fill("800000");
  await page.getByRole("textbox").first().press("Enter");
  await page.getByRole("link", { name: "Example Industries" }).first().click();
  await expect(page).toHaveURL(/research\/EXAMPLE/);
});
