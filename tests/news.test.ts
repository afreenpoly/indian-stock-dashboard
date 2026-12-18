import { it, expect, vi } from "vitest";
import { dedupe, crossed, everything } from "../lib/news";
import { PGlite } from "@electric-sql/pglite";
it("groups syndicated stories and refuses unsafe links", () => {
  const s = {
    title: "Example Industries results",
    source: { name: "Example" },
    publishedAt: "2025-01-01T00:00:00Z",
  };
  expect(
    dedupe(
      [
        "https://example.org/story?utm_source=x",
        "https://example.org/story",
        "https://example.net",
        "javascript:bad",
      ].map((url) => ({ ...s, url })),
    ),
  ).toHaveLength(1);
  expect(crossed(10, 20, 15)).toBe(true);
  expect(crossed(20, 21, 15)).toBe(false);
  expect(crossed(10, 20, 15, true)).toBe(false);
});
it("quota refusal then successful empty response", async () => {
  const request = () =>
    everything(
      "fixture",
      ["Example Industries"],
      "2026-01-01",
      "2026-01-02",
      async () => true,
    );
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 429 }))
      .mockResolvedValueOnce(
        Response.json({ status: "ok", articles: [], totalResults: 0 }),
      ),
  );
  try {
    await expect(request()).rejects.toThrow();
    expect(await request()).toEqual([]);
  } finally {
    vi.unstubAllGlobals();
  }
});
it("allows only one concurrent lease", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      "create table jobs(key text primary key,until_at timestamptz)",
    );
    const claim = () =>
      db.query(
        "insert into jobs values('EX',now()+interval '5 minutes') on conflict(key) do update set until_at=excluded.until_at where jobs.until_at<now() returning key",
      );
    expect(
      (await Promise.all([claim(), claim()])).flatMap((x) => x.rows),
    ).toHaveLength(1);
  } finally {
    await db.close();
  }
});
