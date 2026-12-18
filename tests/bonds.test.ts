import { it, expect } from "vitest";
import { asset } from "../lib/assets";
import { bondSchedule } from "../lib/bonds";
it("requires confirmed future cash flows and counts clean accrued once", () => {
  const terms = asset.parse({
    family: "Bond",
    type: "SDL",
    name: "Test",
    start: "2025-01-01",
    asOf: "2025-01-01",
    maturity: "2026-01-01",
    cost: "1000",
    face: "1000",
    units: "1",
    mark: "1000",
    rate: "8",
    periods: "1",
  });
  expect(bondSchedule(terms)).toBeNull();
  const regular = { ...terms, regularCoupons: true };
  expect(bondSchedule(regular)?.yieldRate).toBeCloseTo(0.08);
  expect(
    bondSchedule({ ...regular, quote: "Clean", accrued: "5", mark: "995" })
      ?.yieldRate,
  ).toBeCloseTo(0.08);
  expect(bondSchedule({ ...regular, quote: "Clean", accrued: "" })).toBeNull();
  expect(bondSchedule({ ...regular, type: "Floating rate" })).toBeNull();
});
