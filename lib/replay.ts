import { setup, sizing, type Strategy } from "./decision";
import type { Bar } from "./market";
export type Fill = {
  signal: string;
  entry: string;
  exit: string;
  net: number;
  cost: number;
  days: number;
  outcome: "stop" | "target" | "timeout";
  ambiguous: boolean;
};
export function execute(
  signal: Bar,
  next: Bar[],
  stop: number,
  target: number,
  fee: number,
  slip = 0.001,
  limit = 10,
): Fill | null {
  const first = next[0];
  if (
    !first ||
    first.date <= signal.date ||
    first.volume <= 0 ||
    first.open < signal.close ||
    !first.complete
  )
    return null;
  const price = Math.ceil(first.open * (1 + slip) * 20) / 20;
  if (
    price > first.high ||
    !sizing(price, stop, target, fee + price * slip, 1000, 50000, 50000)?.valid
  )
    return null;
  for (const [i, b] of next.slice(0, limit).entries()) {
    if (!b.complete || !b.volume) return null;
    const hit = b.low <= stop,
      win = b.high >= target;
    const outcome =
      b.open <= stop
        ? "stop"
        : b.open >= target
          ? "target"
          : hit
            ? "stop"
            : win
              ? "target"
              : "timeout";
    if (outcome === "timeout" && i !== limit - 1) continue;
    const gross =
      outcome === "stop"
        ? Math.min(b.open, stop)
        : outcome === "target"
          ? target
          : b.close;
    const exit = Math.max(b.low, Math.floor(gross * (1 - slip) * 20) / 20);
    return {
      signal: signal.date,
      entry: first.date,
      exit: b.date,
      days: i + 1,
      net: exit - price - fee,
      cost: fee + price - first.open + gross - exit,
      outcome,
      ambiguous: hit && win && b.open > stop && b.open < target,
    };
  }
  return null;
}
const mean = (a: number[]) =>
  a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
export function replay(
  bars: Bar[],
  strategy: Strategy,
  start: number,
  end: number,
  fee = 1,
) {
  const fills: Fill[] = [];
  let skipped = 0,
    net = 0,
    peak = 0,
    drawdown = 0;
  for (let i = Math.max(59, start); i + 10 < end; i++) {
    const idea = setup(bars.slice(0, i + 1), strategy);
    if (!idea?.trigger) continue;
    const f =
      idea.stop && idea.objective
        ? execute(
            bars[i],
            bars.slice(i + 1, i + 11),
            idea.stop,
            idea.objective,
            fee,
          )
        : null;
    if (!f) {
      skipped++;
      continue;
    }
    fills.push(f);
    i += f.days;
    net += f.net;
    peak = Math.max(peak, net);
    drawdown = Math.min(drawdown, net - peak);
  }
  const wins = fills.filter((f) => f.net > 0),
    losses = fills.filter((f) => f.net <= 0);
  return {
    strategy,
    from: bars[start].date,
    to: bars[end - 1].date,
    samples: fills.length,
    skipped,
    net,
    drawdown,
    exposure: fills.reduce((s, x) => s + x.days, 0) / (end - start),
    turnover: fills.length * 2,
    cost: fills.reduce((s, x) => s + x.cost, 0),
    hitRate: fills.length ? wins.length / fills.length : null,
    averageWin: mean(wins.map((f) => f.net)),
    averageLoss: mean(losses.map((f) => f.net)),
    expectancy: mean(fills.map((f) => f.net)),
    ambiguous: fills.filter((f) => f.ambiguous).length,
    unresolved: fills.filter((f) => f.outcome === "timeout").length,
    fills,
  };
}
export type Member = {
  id: string;
  joined: string;
  left?: string;
  series: Bar[];
};
export function rank(universe: Member[], at: string) {
  const past = new Date(at);
  past.setUTCFullYear(past.getUTCFullYear() - 1);
  return universe
    .filter((m) => m.joined <= at && (!m.left || m.left > at))
    .flatMap((m) => {
      const known = m.series.filter((b) => b.date <= at && b.complete),
        end = known.at(-1),
        start = known
          .filter((b) => b.date <= past.toISOString().slice(0, 10))
          .at(-1);
      if (!end || !start || end.date !== at || end.volume < 1000) return [];
      return [{ id: m.id, score: end.close / start.close - 1 }];
    })
    .sort((a, b) => b.score - a.score);
}
export function momentum(u: Member[], benchmark: Bar[]) {
  const rows = [];
  let previous = "";
  for (let i = 260; i < benchmark.length - 1; i++) {
    const b = benchmark[i],
      open = benchmark[i + 1];
    if (b.date.slice(0, 7) === open.date.slice(0, 7)) continue;
    const chosen = rank(u, b.date)[0],
      member = u.find((x) => x.id === chosen?.id);
    const close = benchmark
      .slice(i + 2)
      .find((x) => x.date.slice(0, 7) !== open.date.slice(0, 7));
    if (!close || !member) continue;
    const entry = member.series.find((x) => x.date === open.date),
      exit = member.series.find((x) => x.date === close.date);
    if (!entry?.volume || !exit?.volume) continue;
    const turnover = previous === member.id ? 0 : previous ? 2 : 1,
      cost = turnover * 0.001,
      baseline = close.open / open.open - 1;
    rows.push({
      date: open.date,
      id: member.id,
      turnover,
      cost,
      net: exit.open / entry.open - 1 - cost,
      baseline,
      regime: baseline > 0.02 ? "up" : baseline < -0.02 ? "down" : "sideways",
    });
    previous = member.id;
  }
  return rows;
}
export function calibration(
  events: { forecast: number; actual: 0 | 1 | null }[],
  base: number,
) {
  const known = events.filter((x) => x.actual !== null),
    n = known.length;
  const brier = mean(known.map((x) => (x.forecast - x.actual!) ** 2)),
    reference = mean(known.map((x) => (base - x.actual!) ** 2));
  return {
    n,
    unresolved: events.length - n,
    brier,
    reference,
    estimate: "No reliable estimate",
  };
}
