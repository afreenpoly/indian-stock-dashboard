import { it, expect } from "vitest";
import { asset, valuation } from "../lib/assets";
const value = (family: string, type: string, data: object) =>
  valuation(
    asset.parse({
      name: "Example",
      cost: "100000",
      start: "2025-01-01",
      asOf: "2026-01-01",
      maturity: "2026-01-01",
      family,
      type,
      ...data,
    }),
  );
it("cumulative versus payout FD", () => {
  expect(value("Deposit", "FD", { rate: "8" }).projected?.toFixed(2)).toBe(
    "108243.22",
  );
  expect(
    +value("Deposit", "FD", { rate: "8", payout: "Paid out" }).value!,
  ).toBe(100000);
});
it("purity once", () => {
  for (const [mark, quoted] of [
    ["6000", "24"],
    ["5500", "22"],
  ])
    expect(
      +value("Metal", "Jewellery", { units: "10", mark, quoted, purity: "22" })
        .value!,
    ).toBe(55000);
});
it("separates liabilities, accrued and derivative exposure", () => {
  expect(
    +value("Bond", "SDL", { mark: "100", accrued: "7", quote: "Clean" }).value!,
  ).toBe(107);
  expect(+value("Bond", "SDL", { mark: "107", accrued: "7" }).value!).toBe(107);
  expect(value("Statement", "EPF", {}).basis).toBe("Unpriced");
  expect(+value("Manual", "Liability", { mark: "12" }).value!).toBe(-12);
  expect(
    +value("Derivative", "Equity future", {
      mark: "110",
      settled: "100",
      multiplier: "10",
      margin: "500",
    }).value!,
  ).toBe(600);
});
