import { it, expect } from "vitest";
import { decide, sizing, trail, type Case } from "../lib/decision";
import { allowed, factual } from "../lib/policy";
it("recalculates the gap and preserves original risk", () => {
  expect(sizing(500, 485, 535, 1, 1000, 50000, 50000)).toMatchObject({
    risk: 16,
    reward: 34,
    ratio: 2.125,
    quantity: 62,
    valid: true,
  });
  expect(sizing(515, 485, 535, 1, 1000, 50000, 50000)?.valid).toBe(false);
  expect(trail(485, 480)).toBe(485);
});
it("covers every state and respects existing stops before new entries", () => {
  const data: Case = {
    symbol: "EX",
    asOf: "2026",
    horizon: "Swing",
    held: false,
    fresh: true,
    breach: false,
    material: false,
    confirmed: true,
    eligible: true,
    open: 500,
  };
  expect(
    [
      {},
      { open: 515 },
      { held: true },
      { held: true, material: true },
      { held: true, eligible: false, breach: true },
      { held: true, fresh: false },
    ].map((x) => decide({ ...data, ...x }).state),
  ).toEqual([
    "BUY",
    "WAIT",
    "HOLD",
    "REVIEW",
    "SELL / EXIT",
    "INSUFFICIENT DATA",
  ]);
});
it("requires independent enablement", () => {
  expect(
    allowed(
      "advice",
      [
        {
          scope: "research",
          approved: true,
          reviewed: "2025",
          expires: "2027",
          operator: "test",
          evidence: "fixture",
        },
      ],
      "2026",
      false,
    ),
  ).toBe(false);
  const x = { name: "EX", isin: "demo", state: "BUY" };
  expect(factual(x)).not.toHaveProperty("state");
});
