import { it, expect } from "vitest";
import {
  xirr,
  allocation,
  summary,
  scenario,
  risk,
  twr,
} from "../lib/analytics";
import { sample } from "../lib/demo";
it("reconciles every demo total and shock", () => {
  const d = summary(sample(), "2026-03-31");
  expect(+d.total).toBe(100000);
  expect(d.last?.value).toBe(+d.total);
  expect(allocation(d, "group").map((x) => x.pct)).toEqual([50, 30, 20]);
  expect(+scenario(d, "Equity", -10)).toBe(95000);
});
it("solves dated flows and linked returns", () => {
  expect(
    xirr([
      { date: "2025-01-01", value: -10000 },
      { date: "2026-01-01", value: 11000 },
    ]),
  ).toBeCloseTo(0.1, 9);
  expect(
    xirr([
      { date: "2025-01-01", value: -100 },
      { date: "2026-01-01", value: 230 },
      { date: "2027-01-01", value: -132 },
    ]),
  ).toBeNull();
  expect(
    twr([
      { before: 0, after: 100 },
      { before: 110, after: 210 },
      { before: 231, after: 231 },
    ]),
  ).toBeCloseTo(0.21);
  expect(risk([], [], 0)).toBeNull();
});
