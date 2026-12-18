import { it, expect } from "vitest";
import { ledger, trade, preview, template, csvOut } from "../lib/ledger";
import { update, active } from "../lib/transactions";
const t = (action: string, units: number, price: number) => ({
  ...trade.parse({
    account: "A",
    destination: "B",
    asset: "EX",
    action,
    type: "Equity",
    date: "2024-01-01",
    units: String(units),
    price: String(price),
  }),
  id: "1",
});
it("FIFO disposal and repricing", () => {
  const result = ledger([
    t("Purchase", 10, 100),
    t("Purchase", 5, 120),
    t("Sale", 12, 150),
    t("Mark", 1, 140),
  ]);
  const h = result.positions[0];
  expect(
    [h.realized, h.units, h.cost, h.unrealized, result.gain].map(Number),
  ).toEqual([560, 3, 360, 60, 620]);
});
it("split and transfer preserve wealth", () => {
  const r = ledger([
    t("Purchase", 10, 100),
    t("Split", 2, 0),
    t("Contribution", 1, 400),
    { ...t("Transfer", 1, 300), destination: "B" },
  ]);
  expect(+r.total).toBe(1400);
  expect(+r.contributed).toBe(1400);
  expect(+r.positions[0].cost).toBe(1000);
});
it("validates batches, deduplicates and reverses", () => {
  const entries = preview(template).map((x) => x.trade!);
  const rows = update([], { action: "change", entries, reverse: [] });
  expect(preview(template, {}, active(rows))[0].duplicate).toBe(true);
  expect(() =>
    update(rows, { action: "change", entries, reverse: [] }),
  ).toThrow();
  expect(
    active([
      ...rows,
      ...update(rows, { action: "change", entries: [], reverse: [rows[0].id] }),
    ]),
  ).toHaveLength(0);
  expect(csvOut([{ x: "=2+2" }])).toContain("'=");
});
