import { expect, it } from "vitest";
import { candle } from "../lib/studies";
import { fictional } from "../lib/fixtures";
function body(
  o: number,
  c: number,
  l = Math.min(o, c) - 0.5,
  h = Math.max(o, c) + 0.5,
) {
  return {
    open: o,
    close: c,
    low: l,
    high: h,
    complete: true,
    date: "2026-03-31",
    volume: 10,
  };
}
const decline = fictional("EX", 5).map((x, i) => ({
  ...x,
  open: 13 - i,
  close: 14 - i,
  high: 15 - i,
  low: 12 - i,
}));
const mirror = (x: ReturnType<typeof body>) => ({
  ...x,
  open: 100 - x.open,
  close: 100 - x.close,
  low: 100 - x.high,
  high: 100 - x.low,
});
const cases: [string, string, ReturnType<typeof body>[]][] = [
  ["Hammer", "Shooting star", [body(8, 9, 5, 9.1)]],
  ["Inverted hammer", "Hanging man", [body(8, 9, 7.9, 12)]],
  ["Bullish engulfing", "Bearish engulfing", [body(10, 8), body(7, 11)]],
  ["Bullish harami", "Bearish harami", [body(12, 7), body(8, 10)]],
  ["Piercing line", "Dark cloud cover", [body(12, 7), body(5, 10)]],
  ["Morning star", "Evening star", [body(12, 7), body(5, 5.25), body(7, 11)]],
  [
    "Morning doji star",
    "Evening doji star",
    [body(12, 7), body(5, 5), body(7, 11)],
  ],
];
for (const [first, second, pattern] of cases)
  for (const flip of [false, true]) {
    const name = flip ? second : first,
      context = flip ? decline.map(mirror) : decline,
      shape = flip ? pattern.map(mirror) : pattern;
    it(
      name +
        " checks orientation, context, completion and insufficient history",
      () => {
        expect(candle([...context, ...shape])?.name).toBe(name);
        expect(candle([...context].reverse().concat(shape))?.name).not.toBe(
          name,
        );
        expect(candle(shape)?.name).not.toBe(name);
        const end = shape.at(-1)!;
        expect(
          candle([
            ...context,
            ...shape.slice(0, -1),
            { ...end, open: end.close },
          ])?.name,
        ).not.toBe(name);
        expect(
          candle([
            ...context,
            ...shape.slice(0, -1),
            { ...end, complete: false },
          ])?.status,
        ).toBe("forming");
      },
    );
  }
it("context-free shapes require valid ranges", () => {
  expect(candle([body(1, 1)])?.name).toBe("Doji");
  expect(candle([body(5, 6, 3, 8)])?.name).toBe("Spinning top");
  expect(candle([body(1, 10, 1, 10)])?.name).toBe("Bullish marubozu");
  expect(candle([body(10, 1, 1, 10)])?.name).toBe("Bearish marubozu");
  expect(candle([body(5, 5, 5, 5)])).toBeNull();
  expect(candle([])).toBeNull();
});
