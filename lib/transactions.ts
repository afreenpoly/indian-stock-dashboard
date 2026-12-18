import { z } from "zod";
import { trade, ledger, type Entry } from "./ledger";
import type { Item } from "./schema";
export const change = z.object({
  action: z.literal("change"),
  entries: z.array(trade).max(500),
  reverse: z.array(z.uuid()).max(500),
});
export function active(data: Item[]): Entry[] {
  const removed = new Set(
    data.filter((x) => x.kind === "reverse").map((x) => x.ref),
  );
  return data
    .filter((x) => x.kind === "trade" && !removed.has(x.id))
    .map((x) => ({ ...trade.parse(x.body), id: x.id }));
}
export function update(data: Item[], input: z.infer<typeof change>) {
  const before = active(data);
  const batch = crypto.randomUUID();
  const erase = input.reverse.map((id) => {
    if (!before.some((x) => x.id === id)) throw Error("Unknown transaction");
    return {
      id: crypto.randomUUID(),
      kind: "reverse",
      ref: id,
      body: {},
      batch,
      created: new Date().toISOString(),
    };
  });
  const added = input.entries.map((body) => ({
    id: crypto.randomUUID(),
    kind: "trade",
    body,
    ref: null,
    batch,
    created: new Date().toISOString(),
  }));
  const items = [...erase, ...added];
  const entries = active([...data, ...items]);
  const seen = new Set<string>();
  for (const t of entries)
    if (t.reference) {
      const k = JSON.stringify([t.account, t.reference]);
      if (seen.has(k)) throw Error("Duplicate transaction reference");
      seen.add(k);
    }
  ledger(entries);
  return items;
}
