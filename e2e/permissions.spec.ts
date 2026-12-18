import { test, expect } from "@playwright/test";
test("ordinary pages contain no simulation even with query overrides", async ({
  request,
}) => {
  for (const path of [
    "/",
    "/portfolio",
    "/research/EXAMPLE?scenario=Confirmed+setup",
    "/watchlist",
  ]) {
    const text = await (await request.get(path)).text();
    expect(text).not.toMatch(
      /Training case|SELL \/ EXIT|Confirmed setup|Risk threshold crossed|₹485/,
    );
  }
});
