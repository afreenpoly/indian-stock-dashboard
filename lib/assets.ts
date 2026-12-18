import { z } from "zod";
import { D } from "./ledger";
import type { Item } from "./schema";
export const types = {
  Deposit: ["FD", "RD", "Savings", "Corporate deposit"],
  Metal: ["Physical gold", "Digital gold", "Jewellery", "Silver"],
  Bond: [
    "G-Sec",
    "SDL",
    "T-bill",
    "Corporate bond",
    "NCD",
    "Floating rate",
    "Tax-free bond",
    "SGB",
  ],
  Statement: [
    "EPF",
    "VPF",
    "PPF",
    "NPS",
    "SSY",
    "NSC",
    "KVP",
    "SCSS",
    "Post office",
  ],
  Derivative: [
    "Equity future",
    "Commodity future",
    "Currency future",
    "Equity option",
    "Commodity option",
    "Currency option",
  ],
  Manual: [
    "Property",
    "Unlisted shares",
    "ESOP",
    "PMS",
    "AIF",
    "Insurance surrender",
    "Overseas",
    "Custom",
    "Liability",
  ],
};
export const families = Object.keys(types) as (keyof typeof types)[];
const numeric = z.string().regex(/^\d{1,15}(\.\d{1,12})?$/);
const optional = numeric.or(z.literal("")).default("");
const date = z.iso.date().or(z.literal("")).default("");
export const asset = z
  .object({
    name: z.string().trim().min(1).max(90),
    account: z.string().min(1).max(60).default("Main"),
    family: z.enum(families),
    type: z.string(),
    cost: numeric,
    start: z.iso.date(),
    asOf: z.iso.date(),
    maturity: date,
    rate: optional,
    periods: z.enum(["1", "2", "4", "12"]).default("4"),
    payout: z.enum(["Cumulative", "Paid out"]).default("Cumulative"),
    days: z.enum(["365", "360"]).default("365"),
    paid: optional,
    tax: optional,
    units: numeric.default("1"),
    mark: optional,
    purity: numeric.default("24"),
    quoted: numeric.default("24"),
    accrued: optional,
    quote: z.enum(["Dirty", "Clean"]).default("Dirty"),
    face: optional,
    regularCoupons: z.boolean().default(false),
    side: z.enum(["Long", "Short"]).default("Long"),
    strike: optional,
    multiplier: numeric.default("1"),
    settled: optional,
    margin: optional,
    fx: optional,
    currency: z.string().length(3).default("INR"),
    fxDate: date,
    note: z.string().max(500).default(""),
  })
  .refine(
    (x) =>
      types[x.family].some((v) => v === x.type) &&
      x.asOf >= x.start &&
      (!x.maturity || x.maturity >= x.start) &&
      +x.units > 0 &&
      +x.quoted > 0 &&
      +x.purity > 0 &&
      +x.multiplier > 0 &&
      (x.family !== "Deposit" || (!!x.rate && !!x.maturity)) &&
      (x.family !== "Derivative" ||
        (!!x.maturity && (!x.type.includes("option") || !!x.strike))),
    "Check instrument, dates and contract fields",
  );
export type Asset = z.infer<typeof asset>;
export function valuation(a: Asset) {
  const cost = new D(a.cost),
    units = new D(a.units),
    mark = a.mark ? new D(a.mark) : null;
  let value = mark,
    basis = "Manual",
    projected = null as InstanceType<typeof D> | null,
    exposure = new D(0);
  if (a.family === "Deposit") {
    const n = +a.periods,
      rate = new D(a.rate).div(100);
    function amount(end: string) {
      const years = new D(Date.parse(end) - Date.parse(a.start))
        .div(86400000)
        .div(a.days);
      return cost.mul(rate.div(n).add(1).pow(years.mul(n)));
    }
    basis = mark ? "Statement" : "Contract estimate";
    projected = a.payout === "Paid out" ? cost : amount(a.maturity);
    value =
      mark ??
      (a.payout === "Paid out"
        ? cost
        : amount(a.asOf > a.maturity ? a.maturity : a.asOf));
  } else if (a.family === "Metal") {
    value = mark?.mul(units).mul(a.purity).div(a.quoted) ?? null;
  } else if (a.family === "Bond") {
    value =
      mark?.mul(units).add(a.quote === "Clean" ? a.accrued || 0 : 0) ?? null;
  } else if (a.family === "Statement") {
    basis = "Statement";
  } else if (a.family === "Derivative") {
    const size = units.mul(a.multiplier).mul(a.side === "Long" ? 1 : -1);
    exposure = size.mul(a.strike || mark || 0);
    value = mark
      ? size
          .mul(mark.minus(a.type.includes("option") ? 0 : a.settled || a.cost))
          .plus(a.margin || 0)
      : null;
  } else if (a.type === "Liability") value = mark?.neg() ?? null;
  if (a.currency !== "INR")
    value =
      a.fx && a.fxDate && +a.fx > 0 && a.fxDate <= a.asOf && value
        ? value.mul(a.fx)
        : null;
  return {
    value,
    projected,
    exposure,
    basis: value ? basis : "Unpriced",
    payout: new D(a.paid || 0).minus(a.tax || 0),
  };
}
export function assets(rows: Item[]) {
  const removed = new Set(
    rows.filter((r) => r.kind === "reverse").map((r) => r.ref),
  );
  return rows
    .filter((r) => r.kind === "asset" && !removed.has(r.id))
    .map((r) => ({ id: r.id, ...asset.parse(r.body) }));
}
export const assetChange = z.object({
  action: z.literal("asset"),
  value: asset.nullable(),
  previous: z.uuid().optional(),
});
export function assetRows(
  data: Item[],
  input: z.infer<typeof assetChange>,
): Item[] {
  if (input.previous && !assets(data).some((a) => a.id === input.previous))
    throw Error();
  const row = () => ({
    id: crypto.randomUUID(),
    created: new Date().toISOString(),
    batch: null,
    ref: null,
  });
  return [
    ...(input.previous
      ? [{ ...row(), kind: "reverse", ref: input.previous, body: {} }]
      : []),
    ...(input.value ? [{ ...row(), kind: "asset", body: input.value }] : []),
  ];
}
