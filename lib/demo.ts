import { update } from "./transactions";
import { trade } from "./ledger";
import { asset, assetRows } from "./assets";
import type { Item } from "./schema";
export function sample() {
  const rows: Item[] = update([], {
    action: "change",
    entries: [450, 462, 455, 481, 478, 495, 487, 511, 503, 522, 508, 500].map(
      (price, i) =>
        trade.parse({
          date: new Date(Date.UTC(2025, i + 4, 0)).toISOString().slice(0, 10),
          account: "Main",
          asset: "Example Industries",
          sector: "Manufacturing",
          type: "Equity",
          action: i ? "Mark" : "Purchase",
          units: i ? "1" : "100",
          price: String(price),
        }),
    ),
    reverse: [],
  });
  for (const extra of [
    {
      family: "Deposit",
      name: "Example Bank",
      type: "FD",
      rate: "6",
      mark: "30000",
      cost: "28500",
      maturity: "2026-09-30",
    },
    {
      family: "Metal",
      name: "Gold",
      type: "Physical gold",
      units: "4",
      mark: "5000",
      cost: "18000",
    },
  ]) {
    rows.push(
      ...assetRows(rows, {
        action: "asset",
        value: asset.parse({
          ...extra,
          account: "Savings",
          start: "2025-04-30",
          asOf: "2025-04-30",
        }),
      }),
    );
  }
  return rows;
}
