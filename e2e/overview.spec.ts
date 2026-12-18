import { test, expect } from "@playwright/test";
test("allocation filters holdings", async ({ page }) => {
  await page.goto("/demo");
  await expect(page.locator(".total")).toHaveText("₹1,00,000.00");
  await page.getByRole("link", { name: "Equity", exact: true }).click();
  await expect(page.getByLabel("Filter", { exact: true })).toHaveValue(
    "Equity",
  );
});
