import { it, expect, vi } from "vitest";
import { lookup, examples, series, twelve, weekly } from "../lib/market";
it("maps exchange codes to one exposure", () => {
  expect(lookup(examples, "800000")[0].isin).toBe(
    lookup(examples, "example")[0].isin,
  );
});
it("respects session publication and split knowledge", () => {
  const dates = ["2026-01-01", "2026-01-02"];
  const cal = dates.map((date, i) => ({
    date,
    publish: date + "T11:00Z",
    weekEnds: i === 1,
  }));
  const bars = dates.map((date, i) => {
    const price = i ? 50 : 100;
    return {
      date,
      open: price,
      close: price,
      high: price,
      low: price,
      volume: 10,
      complete: true,
    };
  });
  const result = series(
    bars,
    cal,
    [{ known: dates[0], effective: dates[1], factor: 2 }],
    "2026-01-04",
  );
  expect(result.stale).toBe(false);
  expect(result.adjusted.map((b) => b.close)).toEqual([50, 50]);
  expect(weekly(result.adjusted, cal)[0].volume).toBe(30);
  expect(series(bars.slice(0, 1), cal, [], "2026-01-04").stale).toBe(true);
  expect(() => series([...bars, ...bars], cal, [], "2026-01-04")).toThrow();
});
it("requests raw daily prices", async () => {
  const f = vi.fn(async () =>
    Response.json({
      meta: { symbol: "EX", currency: "INR", exchange: "NSE" },
      values: [],
    }),
  );
  vi.stubGlobal("fetch", f);
  try {
    await twelve("fixture", "NSE", new Set()).load("EX", "2025-01-01");
    expect(f).toHaveBeenCalledWith(
      expect.stringContaining("adjust=none"),
      expect.anything(),
    );
  } finally {
    vi.unstubAllGlobals();
  }
});
