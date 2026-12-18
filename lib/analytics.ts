import { D, ledger } from "./ledger";
import { assets, valuation } from "./assets";
import { active } from "./transactions";
import type { Item } from "./schema";
export type Flow = { date: string; value: number };
const days = (a: string, b: string) =>
  (Date.parse(b) - Date.parse(a)) / 86400000;
export function xirr(flows: Flow[]) {
  const first = flows[0]?.date;
  if (
    !first ||
    !flows.some((f) => f.value < 0) ||
    !flows.some((f) => f.value > 0)
  )
    return null;
  const npv = (r: number) =>
    flows.reduce(
      (s, f) => s + f.value * Math.exp((-r * days(first, f.date)) / 365),
      0,
    );
  const roots: number[] = [];
  let a = -12,
    fa = npv(a);
  for (let i = 1; i <= 1200; i++) {
    const b = i / 50 - 12,
      fb = npv(b);
    if (fa * fb < 0 || fb === 0) {
      let l = a,
        h = b;
      for (let j = 0; j < 65; j++) {
        const m = (l + h) / 2;
        if (npv(l) * npv(m) <= 0) h = m;
        else l = m;
      }
      const x = (l + h) / 2;
      if (
        Math.abs(npv(x)) < 1e-5 &&
        Math.abs(npv(x + 0.00001) - npv(x - 0.00001)) > 1e-9
      )
        roots.push(Math.expm1(x));
    }
    a = b;
    fa = fb;
  }
  return roots.length === 1 ? roots[0] : null;
}
export function twr(points: { before: number; after: number }[]) {
  if (points.length < 2 || points.slice(0, -1).some((p) => p.after <= 0))
    return null;
  return (
    points.slice(1).reduce((v, p, i) => (v * p.before) / points[i].after, 1) - 1
  );
}
export function risk(
  returns: number[],
  index: number[],
  annualRF: number,
  frequency = 252,
) {
  if (
    returns.length < 60 ||
    returns.length !== index.length ||
    ![...returns, ...index].every(Number.isFinite)
  )
    return null;
  const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
  const avg = mean(returns),
    base = mean(index),
    rf = Math.pow(1 + annualRF, 1 / frequency) - 1;
  const variance = (a: number[], v: number) => mean(a.map((x) => (x - v) ** 2));
  const sd = Math.sqrt(variance(returns, avg)),
    b = Math.sqrt(variance(index, base)),
    cov = mean(returns.map((x, i) => (x - avg) * (index[i] - base)));
  const downside = Math.sqrt(
    mean(returns.map((x) => Math.min(x - rf, 0) ** 2)),
  );
  let high = 1,
    value = 1,
    drawdown = 0;
  for (const r of returns) {
    value *= 1 + r;
    high = Math.max(high, value);
    drawdown = Math.min(drawdown, value / high - 1);
  }
  return {
    volatility: sd * Math.sqrt(frequency),
    drawdown,
    beta: b ? cov / (b * b) : null,
    correlation: b * sd ? cov / (b * sd) : null,
    sharpe: sd ? ((avg - rf) * Math.sqrt(frequency)) / sd : null,
    sortino: downside ? ((avg - rf) * Math.sqrt(frequency)) / downside : null,
  };
}
export function summary(rows: Item[], date: string) {
  const trades = active(rows).filter((t) => t.date <= date),
    other = assets(rows).filter((a) => a.asOf <= date),
    book = ledger(trades);
  const lines = [
    ...book.positions
      .filter((h) => h.units.gt(0))
      .map((h) => ({
        name: h.asset,
        group: h.type,
        value: h.value,
        account: h.account,
        issuer: h.issuer || h.asset,
        sector: h.sector || "Unknown",
        liquidity: h.liquidity || "Unknown",
        date: h.marked,
        basis: h.basis,
      })),
    ...[...book.cash].map(([account, value]) => ({
      name: "Cash",
      group: "Cash",
      value,
      account,
      issuer: account,
      sector: "Cash",
      liquidity: "Liquid",
      date,
      basis: "Statement",
    })),
    ...other.map((a) => {
      const v = valuation(a);
      return {
        name: a.name,
        group: a.family,
        value: v.value,
        account: a.account,
        issuer: a.name,
        sector: "Unknown",
        liquidity: a.maturity || "Unknown",
        date: a.asOf,
        basis: v.basis,
      };
    }),
  ];
  const total = lines.reduce((s, x) => s.plus(x.value ?? 0), new D(0)),
    positive = lines
      .filter((x) => x.value?.gt(0))
      .sort((a, b) => Number(b.value) - Number(a.value));
  const denominator = positive.reduce((s, x) => s.plus(x.value!), new D(0));
  const incomplete =
    lines.some((x) => !x.value) ||
    book.incomplete ||
    other.some(
      (x) => x.family === "Derivative" || x.type === "Liability" || +x.paid > 0,
    );
  const flows = [
    ...book.flows.map((f) => ({ date: f.date, value: +f.value })),
    ...other.map((a) => ({ date: a.start, value: +a.cost })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  const contributed = other.reduce((s, a) => s.plus(a.cost), book.contributed);
  const timeline = [
    ...new Set([...trades.map((t) => t.date), ...other.map((a) => a.asOf)]),
  ]
    .sort()
    .map((day) => {
      const b = ledger(trades, day),
        included = other.filter((a) => a.asOf <= day);
      return {
        day,
        value: +included.reduce(
          (s, a) => s.plus(valuation(a).value ?? 0),
          b.total,
        ),
        contributed: +included.reduce((s, a) => s.plus(a.cost), b.contributed),
      };
    });
  const last = timeline.at(-1),
    prev = timeline.at(-2);
  const change =
    last && prev && !incomplete
      ? last.value - prev.value - last.contributed + prev.contributed
      : null;
  const invested = flows.filter((f) => f.value !== 0);
  const period = invested.length && last ? days(invested[0].date, last.day) : 0;
  const annual =
    incomplete || period < 365 || !last
      ? null
      : invested.length === 1 && invested[0].value > 0 && last.value > 0
        ? (last.value / invested[0].value) ** (365 / period) - 1
        : xirr([
            ...invested.map((f) => ({ ...f, value: -f.value })),
            { date: last.day, value: last.value },
          ]);
  return {
    lines,
    total,
    positive,
    denominator,
    incomplete,
    book,
    other,
    contributed,
    gain: total.minus(contributed),
    annual,
    method: invested.length === 1 ? "CAGR" : "XIRR",
    timeline,
    change,
    last,
    stale: positive
      .filter((x) => days(x.date, date) > 30)
      .reduce((s, x) => s.plus(x.value!), new D(0)),
  };
}
export function allocation(
  data: ReturnType<typeof summary>,
  by: "group" | "account" | "issuer" | "sector" | "liquidity",
) {
  const totals = new Map<string, InstanceType<typeof D>>();
  for (const x of data.positive)
    totals.set(x[by], (totals.get(x[by]) ?? new D(0)).plus(x.value!));
  return [...totals]
    .map(([name, value]) => ({
      name,
      value: +value,
      pct: +value.mul(100).div(data.denominator),
    }))
    .sort((a, b) => b.value - a.value);
}
export function scenario(
  data: ReturnType<typeof summary>,
  group: string,
  percent: number,
) {
  return data.total.plus(
    data.positive
      .filter((x) => x.group === group)
      .reduce((s, x) => s.plus(x.value!), new D(0))
      .mul(percent)
      .div(100),
  );
}
