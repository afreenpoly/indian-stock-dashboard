import { test, expect } from "@playwright/test";
test("private routes deny anonymous access", async ({ request, page }) => {
  expect((await request.get("/api/private")).status()).toBe(401);
  expect(
    (
      await request.post("/api/private", {
        data: { action: "erase", confirm: "DELETE" },
      })
    ).status(),
  ).toBe(403);
  await page.goto("/settings");
  await expect(page.getByText(/Private tracking is offline/)).toBeVisible();
});
