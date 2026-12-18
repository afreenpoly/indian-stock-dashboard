import { bar, type Bar } from "./market";
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const last = (a: number[]) => a.at(-1) ?? null;
export const ema = (a: number[], n: number, wilder = false) => {
  if (a.length < n) return [];
  const out = [mean(a.slice(0, n))],
    k = wilder ? 1 / n : 2 / (n + 1);
  for (const v of a.slice(n)) out.push(out.at(-1)! * (1 - k) + k * v);
  return out;
};
export function studies(input: Bar[], baseline = 10) {
  const bars = input.filter((b) => b.complete),
    c = bars.map((b) => b.close),
    p = c.at(-1);
  const delta = c.slice(1).map((v, i) => v - c[i]),
    up = ema(
      delta.map((x) => Math.max(0, x)),
      14,
      true,
    ),
    down = ema(
      delta.map((x) => Math.max(0, -x)),
      14,
      true,
    );
  const rsis = up.map((u, i) =>
    u + down[i] === 0 ? 50 : (100 * u) / (u + down[i]),
  );
  const short = ema(c, 12),
    long = ema(c, 26),
    macds = long.map((x, i) => short[i + 14] - x),
    signals = ema(macds, 9);
  const hist = signals.map((x, i) => macds[i + 8] - x),
    h = last(hist),
    prior = hist.at(-2);
  const cross =
    prior === undefined || h === null
      ? null
      : prior <= 0 && h > 0
        ? "Bullish"
        : prior >= 0 && h < 0
          ? "Bearish"
          : null;
  const ranges = bars
    .slice(1)
    .map((b, i) =>
      Math.max(b.high - b.low, Math.abs(b.high - c[i]), Math.abs(b.low - c[i])),
    );
  const atrs = ema(ranges, 14, true),
    atr = last(atrs);
  const di = [1, -1].map((side) =>
    ema(
      bars.slice(1).map((b, i) => {
        const u = b.high - bars[i].high,
          d = bars[i].low - b.low;
        return side === 1 ? (u > d && u > 0 ? u : 0) : d > u && d > 0 ? d : 0;
      }),
      14,
      true,
    ).map((x, i) => (atrs[i] ? (100 * x) / atrs[i] : 0)),
  );
  const dx = di[0].map((x, i) =>
    x + di[1][i] ? (100 * Math.abs(x - di[1][i])) / (x + di[1][i]) : 0,
  );
  const window = c.slice(-20),
    mid = mean(window),
    sd = Math.sqrt(mean(window.map((x) => (x - mid) ** 2)));
  const volumes = bars.slice(-baseline - 1, -1).map((b) => b.volume);
  const fast = ema(c, 20),
    slow = ema(c, 50);
  return {
    rsis,
    macds,
    signals,
    hist,
    rsi: last(rsis),
    flat: !!up.length && last(up) === 0 && last(down) === 0,
    macd: last(macds),
    signal: last(signals),
    cross,
    atr,
    atrPct: atr && p ? (100 * atr) / p : null,
    plusDI: last(di[0]),
    minusDI: last(di[1]),
    adx: last(ema(dx, 14, true)),
    bands: c.length >= 20 ? [mid - 2 * sd, mid, mid + 2 * sd] : null,
    relative:
      volumes.length === baseline && mean(volumes) > 0
        ? bars.at(-1)!.volume / mean(volumes)
        : null,
    ema20: last(fast),
    ema50: last(slow),
    sma200: c.length >= 200 ? mean(c.slice(-200)) : null,
    rising: slow.length > 1 && slow.at(-1)! > slow.at(-2)!,
  };
}
function shape(b: Bar) {
  const r = b.high - b.low,
    body = Math.abs(b.close - b.open);
  return {
    r,
    body,
    ratio: body / r,
    top: Math.max(b.open, b.close),
    bottom: Math.min(b.open, b.close),
    upper: b.high - Math.max(b.open, b.close),
    lower: Math.min(b.open, b.close) - b.low,
    up: b.close > b.open,
  };
}
export function candle(input: Bar[], tick = 0.05) {
  const b = input.at(-1);
  if (!b || !bar.safeParse(b).success || b.high === b.low) return null;
  const m = shape(b),
    t = tick * 0.001;
  const context = (n: number) => {
    const a = input.slice(-n - 5, -n).filter((x) => x.complete);
    if (a.length !== 5) return 0;
    const slope = a.reduce((v, x, i) => v + (i - 2) * x.close, 0),
      change = a[4].close - a[0].close;
    return slope * change > 0 ? Math.sign(change) : 0;
  };
  const dir = m.up ? 1 : -1,
    trend = context(1);
  const prev = input.at(-2),
    first = input.at(-3);
  function result(name: string) {
    return {
      name,
      date: b!.date,
      measurements: m,
      status: b!.complete ? "detected" : "forming",
    };
  }
  if (prev && first && first.high > first.low && prev.high > prev.low) {
    const a = shape(first),
      s = shape(prev);
    if (
      context(3) === -dir &&
      a.up !== m.up &&
      a.ratio >= 0.6 &&
      s.ratio <= 0.3 &&
      m.ratio >= 0.6 &&
      (m.up
        ? s.top < a.bottom && s.top < m.bottom
        : s.bottom > a.top && s.bottom > m.top) &&
      dir * (b.close - (first.close + first.open) / 2) > 0
    )
      return result(
        (m.up ? "Morning" : "Evening") +
          (s.ratio <= 0.1 ? " doji" : "") +
          " star",
      );
  }
  if (prev && prev.high > prev.low && context(2) === -dir) {
    const a = shape(prev);
    if (m.up !== a.up && m.ratio > 0.1 && a.ratio > 0.1) {
      if (m.bottom <= a.bottom && m.top >= a.top && m.body > a.body + t)
        return result(m.up ? "Bullish engulfing" : "Bearish engulfing");
      if (a.ratio >= 0.6 && m.bottom > a.bottom && m.top < a.top)
        return result(m.up ? "Bullish harami" : "Bearish harami");
      if (
        (m.up ? b.open < prev.low : b.open > prev.high) &&
        dir * (b.close - (prev.open + prev.close) / 2) > 0 &&
        dir * (prev.open - b.close) > 0
      )
        return result(m.up ? "Piercing line" : "Dark cloud cover");
    }
  }
  if (m.ratio <= 0.1) return result("Doji");
  if (m.ratio >= 0.9 && Math.max(m.upper, m.lower) <= 0.05 * m.r + t)
    return result(m.up ? "Bullish marubozu" : "Bearish marubozu");
  if (trend && m.lower + t >= 2 * m.body && m.upper <= 0.1 * m.r + t)
    return result(trend < 0 ? "Hammer" : "Hanging man");
  if (trend && m.upper + t >= 2 * m.body && m.lower <= 0.1 * m.r + t)
    return result(trend < 0 ? "Inverted hammer" : "Shooting star");
  if (m.ratio <= 0.3 && Math.min(m.upper, m.lower) >= m.body - t)
    return result("Spinning top");
  return null;
}
export function zones(input: Bar[], tolerance: number) {
  const b = input.filter((x) => x.complete).slice(-504);
  const groups: {
    low: number;
    high: number;
    kind: string;
    indices: number[];
    dates: string[];
    known: string;
  }[] = [];
  for (let i = 2; i < b.length - 2; i++)
    for (const field of ["high", "low"] as const) {
      const value = b[i][field],
        near = b.slice(i - 2, i + 3).map((x) => x[field]);
      if (
        (field === "high" ? Math.max(...near) : Math.min(...near)) !== value ||
        near.filter((x) => x === value).length > 1
      )
        continue;
      const group = groups.find(
        (x) =>
          x.kind === field &&
          Math.abs((x.high + x.low) / 2 - value) <= tolerance,
      );
      if (!group)
        groups.push({
          low: value,
          high: value,
          kind: field,
          indices: [i],
          dates: [b[i].date],
          known: b[i + 2].date,
        });
      else if (i - group.indices.at(-1)! >= 5) {
        group.indices.push(i);
        group.dates.push(b[i].date);
        group.low = Math.min(group.low, value);
        group.high = Math.max(group.high, value);
        group.known = b[i + 2].date;
      }
    }
  return groups.map((g) => {
    const middle = b.slice(g.indices[0] + 1, g.indices.at(-1));
    const neckline =
      g.indices.length < 2
        ? null
        : g.kind === "high"
          ? Math.min(...middle.map((x) => x.low))
          : Math.max(...middle.map((x) => x.high));
    return {
      ...g,
      established: g.indices.length >= 3,
      neckline,
      confirmed:
        neckline !== null &&
        (g.kind === "high"
          ? b.at(-1)!.close < neckline
          : b.at(-1)!.close > neckline),
    };
  });
}
