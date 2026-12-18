import { test, expect } from "vitest";
import {
  sampleReports,
  available,
  dcf,
  assumptions,
  ratios,
} from "../lib/finance";
test("filing clock and negative earnings", () => {
  const reports = sampleReports(),
    r = reports.at(-1)!;
  expect(available(reports, r.period)).toHaveLength(4);
  expect(ratios({ ...r, pat: -1 }, 100).pe).toBeNull();
});
test("suppresses lender, failed reconciliation and unstable perpetuity", () => {
  const r = sampleReports().at(-1)!;
  expect(dcf(r, assumptions, 500, "bank")).toBeNull();
  expect(dcf({ ...r, cash: 0 }, assumptions, 500)).toBeNull();
  expect(dcf(r, { ...assumptions, wacc: 0.04 }, 500)).toBeNull();
  expect(dcf(r, assumptions, 500)!.value).toBeGreaterThan(
    dcf(r, { ...assumptions, wacc: 0.13 }, 500)!.value,
  );
});
