import { it, expect } from "vitest";
import { studies, candle, zones } from "../lib/studies";
import { fictional } from "../lib/fixtures";
const bars = fictional("EX", 80).map((b, i) => ({
  ...b,
  open: 99 + i,
  close: 100 + i,
  low: 98 + i,
  high: 101 + i,
}));
it("waits for seeds and suppresses provisional and repeated signals", () => {
  expect(studies(bars.slice(0, 14)).rsi).toBeNull();
  expect(studies(bars.slice(0, 15)).rsi).toBe(100);
  expect(studies(bars.slice(0, 33)).signal).toBeNull();
  expect(studies(bars.slice(0, 34)).signal).toBeCloseTo(7);
  expect(studies(bars).cross).toBeNull();
  expect(studies(bars.map((b) => ({ ...b, close: 10 }))).rsi).toBe(50);
  expect(studies([...bars, { ...bars[0], complete: false }])).toEqual(
    studies(bars),
  );
});
it("uses earlier slope and excludes unconfirmed pivots", () => {
  const end = { ...bars[0], open: 179, close: 180, high: 180, low: 176 };
  expect(candle([...bars, end])?.name).toBe("Hanging man");
  expect(candle([...bars].reverse().concat(end))?.name).toBe("Hammer");
  expect(candle([end])).toBeNull();
  expect(candle([...bars, { ...end, low: 178.8 }])).toBeNull();
  expect(zones([...bars, { ...end, high: 400 }], 1)).toEqual([]);
});
