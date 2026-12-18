import Decimal from "decimal.js";
import { z } from "zod";
import Papa from "papaparse";
export const D = Decimal.clone({ precision: 40 });
const amount = z.string().regex(/^\d{1,15}(\.\d{1,12})?$/);
const name = z.string().trim().min(1).max(90);
export const trade = z
  .object({
    date: z.iso.date(),
    account: name,
    asset: name,
    type: z.enum(["Equity", "ETF", "Fund", "Cash"]),
    action: z.enum([
      "Purchase",
      "Opening",
      "Sale",
      "Contribution",
      "Withdrawal",
      "Income",
      "Reinvest",
      "Fee",
      "Tax",
      "Split",
      "Bonus",
      "Rights",
      "Transfer",
      "Mark",
      "Redemption",
      "Maturity",
      "Merger",
    ]),
    units: amount.refine((v) => new D(v).gt(0)),
    price: amount,
    fees: amount.default("0"),
    funding: z.enum(["External", "Cash"]).default("External"),
    destination: z.string().max(90).default(""),
    reference: z.string().max(1600).default(""),
    activity: z
      .enum(["Delivery", "Intraday", "Derivative"])
      .default("Delivery"),
    isin: z.string().trim().toUpperCase().max(30).default(""),
    scheme: z.string().max(50).default(""),
    plan: z.enum(["Direct", "Regular"]).default("Direct"),
    option: z.enum(["Growth", "IDCW"]).default("Growth"),
    note: z.string().max(500).default(""),
    sector: z.string().max(60).default(""),
    issuer: z.string().max(90).default(""),
    liquidity: z.string().max(50).default(""),
  })
  .refine(
    (t) =>
      !["Split", "Bonus", "Merger", "Mark"].includes(t.action) || +t.fees === 0,
    "Record corporate action fees separately",
  )
  .refine(
    (t) =>
      t.type !== "Cash" ||
      [
        "Contribution",
        "Withdrawal",
        "Income",
        "Transfer",
        "Fee",
        "Tax",
      ].includes(t.action),
    "Use a contribution or withdrawal for cash",
  )
  .refine((t) => t.type !== "Fund" || !!t.scheme, "Enter scheme code")
  .refine(
    (t) => !["Transfer", "Merger"].includes(t.action) || !!t.destination,
    "Enter destination",
  );
export type Trade = z.infer<typeof trade>;
export type Entry = Trade & { id: string };
type Lot = { units: Decimal; cost: Decimal; date: string };
const key = (t: Trade) =>
  JSON.stringify([
    t.account,
    t.type,
    t.type === "Fund" ? [t.scheme, t.plan, t.option] : t.isin || t.asset,
  ]);
function holding(t: Trade) {
  return {
    ...t,
    lots: [] as Lot[],
    history: [] as Entry[],
    mark: null as Decimal | null,
    marked: "",
    income: new D(0),
    charges: new D(0),
    realized: new D(0),
  };
}
export function ledger(entries: Entry[], asOf = "9999-12-31") {
  const groups = new Map<string, ReturnType<typeof holding>>(),
    cash = new Map<string, Decimal>(),
    flows: { date: string; value: Decimal; account: string }[] = [],
    sales: {
      asset: string;
      activity: string;
      account: string;
      date: string;
      acquired: string;
      units: Decimal;
      cost: Decimal;
      proceeds: Decimal;
      charges: Decimal;
    }[] = [];
  let incomplete = false;
  function get(t: Trade) {
    const k = key(t);
    if (!groups.has(k)) groups.set(k, holding(t));
    return groups.get(k)!;
  }
  function balance(a: string, v: Decimal) {
    const b = (cash.get(a) ?? new D(0)).plus(v);
    if (b.lt(0)) throw Error("Insufficient cash in " + a);
    cash.set(a, b);
  }
  for (const t of entries
    .filter((x) => x.date <= asOf)
    .sort((a, b) => a.date.localeCompare(b.date))) {
    const h = get(t),
      q = new D(t.units),
      p = new D(t.price),
      gross = p.mul(q),
      fee = new D(t.fees),
      debit = gross.plus(fee),
      a = t.account;
    h.history.push(t);
    h.charges = h.charges.plus(fee);
    function external(value: Decimal, account = a) {
      flows.push({ date: t.date, value, account });
    }
    function pay(v: Decimal) {
      if (t.funding === "External") external(v);
      else balance(a, v.neg());
    }
    function mark(v: Decimal) {
      h.mark = v;
      h.marked = t.date;
    }
    switch (t.action) {
      case "Contribution":
      case "Withdrawal": {
        const v = t.action === "Contribution" ? gross : gross.neg();
        balance(a, v.minus(fee));
        external(v);
        break;
      }
      case "Transfer":
        if (a === t.destination) throw Error("Choose a different account");
        balance(a, debit.neg());
        balance(t.destination, gross);
        external(gross.neg());
        external(gross, t.destination);
        break;
      case "Tax":
      case "Fee":
        pay(debit);
        h.charges = h.charges.plus(gross);
        break;
      case "Mark":
        mark(p);
        break;
      case "Income":
        balance(a, gross.minus(fee));
        h.income = h.income.plus(gross);
        break;
      case "Split":
      case "Bonus": {
        if (!h.lots.length) throw Error("Missing holding");
        const factor = t.action === "Bonus" ? q.plus(1) : q;
        for (const l of h.lots) l.units = l.units.mul(factor);
        if (h.mark) mark(h.mark.div(factor));
        break;
      }
      case "Merger": {
        const next = get({ ...t, asset: t.destination, isin: "" });
        if (next === h || !h.lots.length) throw Error("Invalid merger");
        for (const l of h.lots) next.lots.push({ ...l, units: l.units.mul(q) });
        next.history.push(t);
        h.lots = [];
        break;
      }
      case "Sale":
      case "Redemption":
      case "Maturity": {
        let left = q;
        while (left.gt(0)) {
          const l = h.lots[0];
          if (!l) throw Error("Insufficient units for " + t.asset);
          const units = D.min(left, l.units),
            cost = l.cost.mul(units).div(l.units),
            charges = fee.mul(units).div(q),
            proceeds = p.mul(units);
          sales.push({
            asset: t.asset,
            activity: t.activity,
            account: a,
            date: t.date,
            acquired: l.date,
            units,
            cost,
            proceeds,
            charges,
          });
          h.realized = h.realized.plus(proceeds).minus(cost).minus(charges);
          l.cost = l.cost.minus(cost);
          l.units = l.units.minus(units);
          left = left.minus(units);
          if (l.units.isZero()) h.lots.shift();
        }
        balance(a, gross.minus(fee));
        mark(p);
        break;
      }
      default:
        if (t.action === "Opening") incomplete = true;
        else if (t.action === "Reinvest") {
          h.income = h.income.plus(gross);
          if (fee.gt(0)) pay(fee);
        } else pay(debit);
        h.lots.push({ date: t.date, units: q, cost: debit });
        mark(p);
    }
  }
  const positions = [...groups.values()].map((h) => {
    const cost = h.lots.reduce((v, l) => v.plus(l.cost), new D(0)),
      units = h.lots.reduce((v, l) => v.plus(l.units), new D(0)),
      value = h.mark?.mul(units) ?? null;
    return {
      ...h,
      cost,
      units,
      value,
      unrealized: value?.minus(cost),
      basis: h.mark ? (h.type === "Fund" ? "NAV" : "Manual") : "Unpriced",
    };
  });
  const total = positions.reduce(
      (v, h) => v.plus(h.value ?? 0),
      [...cash.values()].reduce((v, c) => v.plus(c), new D(0)),
    ),
    contributed = flows.reduce((v, f) => v.plus(f.value), new D(0));
  return {
    positions,
    cash,
    sales,
    flows,
    total,
    contributed,
    incomplete,
    gain: total.minus(contributed),
  };
}
export const template =
  "date,account,asset,type,action,units,price,fees,reference\n2025-01-01,Main,Example,Equity,Purchase,10,100,0,EX-1";
export function preview(
  csv: string,
  map: Record<string, string> = {},
  existing: Trade[] = [],
) {
  const seen = new Map<string, number>(),
    parsed = Papa.parse<Record<string, string>>(csv, {
      header: true,
      skipEmptyLines: "greedy",
    });
  if (parsed.errors.length)
    throw Error(
      "Check CSV columns near row " + ((parsed.errors[0].row ?? 0) + 2),
    );
  return parsed.data.map((row, i) => {
    const data = Object.fromEntries(
      Object.entries(row)
        .filter(([, v]) => v !== "")
        .map(([k, v]) => [map[k] || k, v]),
    );
    const r = trade.safeParse(data);
    if (!r.success)
      return {
        error:
          "Row " +
          (i + 2) +
          " · " +
          r.error.issues
            .map((x) => x.path.join(".") + " " + x.message)
            .join(", "),
      };
    const t = r.data,
      signature = JSON.stringify(t),
      n = (seen.get(signature) ?? 0) + 1;
    seen.set(signature, n);
    const reference = t.reference || "csv-" + signature + "-" + n;
    return {
      trade: { ...t, reference },
      duplicate: existing.some(
        (x) => x.account === t.account && x.reference === reference,
      ),
    };
  });
}
export const csvOut = (rows: object[]) =>
  Papa.unparse(rows, { escapeFormulae: /^[\s]*[=+@\-\t\r]/ });
