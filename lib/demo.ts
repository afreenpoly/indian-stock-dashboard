import { update } from "./transactions";
import { trade } from "./ledger";
export function sample(): import("./schema").Item[] {
  return update([], {
    action: "change",
    entries: [
      trade.parse({
        date: "2025-04-01",
        account: "Main",
        asset: "Example Industries",
        type: "Equity",
        action: "Purchase",
        units: "100",
        price: "450",
      }),
      trade.parse({
        date: "2026-03-31",
        account: "Main",
        asset: "Example Industries",
        type: "Equity",
        action: "Mark",
        units: "1",
        price: "500",
      }),
    ],
    reverse: [],
  });
}
