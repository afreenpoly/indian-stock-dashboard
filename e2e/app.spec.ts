import { test, expect } from "@playwright/test";
for (const width of [360, 1280])
  test("sample navigation " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await page.getByText("Explore a sample").click();
    await expect(page.getByText(/Fictional sample/)).toBeVisible();
    await page.getByRole("link", { name: "Portfolio", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Portfolio", exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.getByText("Exit sample").click();
    await expect(page.getByText(/Fictional sample/)).toHaveCount(0);
  });
