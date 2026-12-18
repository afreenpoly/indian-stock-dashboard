import { D } from "./ledger";
import { candle, studies, zones } from "./studies";
import type { Bar } from "./market";
export function sizing(
  entry: number,
  stop: number,
  target: number,
  cost: number,
  budget: number,
  cash: number,
  cap: number,
  lot = 1,
) {
  if (!(
    stop > 0 &&
    stop < entry &&
    entry < target &&
    cost >= 0 &&
    lot >= 1 &&
    budget >= 0 &&
    cash >= 0 &&
    cap >= 0
  ))
    return null;
  const risk = new D(entry).minus(stop).add(cost),
    reward = new D(target).minus(entry).minus(cost);
  if (!reward.isPositive()) return null;
  const ratio = reward.div(risk),
    quantity = D.min(
      new D(budget).div(risk),
      new D(cash).div(new D(entry).plus(cost)),
      new D(cap).div(entry),
    )
      .div(lot)
      .floor()
      .mul(lot);
  return {
    risk: +risk,
    reward: +reward,
    ratio: +ratio,
    quantity: +quantity,
    valid: ratio.gte(1.5) && quantity.gt(0),
  };
}
export const strategies = [
  "Support reversal",
  "Range breakout",
  "Trend pullback",
  "Range reversal",
] as const;
export type Strategy = (typeof strategies)[number];
export function setup(bars: Bar[], strategy: Strategy) {
  if (bars.length < 60 || bars.some((b) => !b.complete)) return null;
  const b = bars.at(-1)!,
    prev = bars.at(-2)!,
    s = studies(bars),
    prior = studies(bars.slice(0, -1)),
    atr = s.atr!;
  const levels = zones(bars.slice(0, -1), atr / 2).filter((z) => z.established);
  const floor = levels
    .filter((z) => z.kind === "low" && z.low < b.close)
    .sort((a, b) => b.low - a.low)[0];
  const ceiling = levels
    .filter((z) => z.kind === "high" && z.low > b.close)
    .sort((a, b) => a.low - b.low)[0];
  const high = Math.max(...bars.slice(-21, -1).map((x) => x.high)),
    trend = s.ema20! > s.ema50! && s.rising;
  let stop: number | undefined,
    trigger = false,
    objective = ceiling?.low;
  switch (strategy) {
    case "Range breakout":
      trigger = b.close > high && trend && (s.relative ?? 0) >= 1.5;
      stop = high - atr * 0.5;
      break;
    case "Trend pullback":
      trigger = trend && prev.low <= prior.ema20! && b.close > prev.high;
      stop = Math.min(...bars.slice(-6).map((x) => x.low)) - atr * 0.5;
      objective = high;
      break;
    case "Range reversal":
      trigger =
        !!floor &&
        !!ceiling &&
        s.adx! < 20 &&
        prev.low <= floor.high + atr * 0.5 &&
        prior.rsi! <= 30 &&
        s.rsi! > 30 &&
        prev.close < prior.bands![0] &&
        b.close > s.bands![0];
      if (floor) stop = floor.low - atr * 0.5;
      break;
    case "Support reversal":
      if (floor)
        for (let n = 1; n <= 3; n++) {
          const pattern = candle(bars.slice(0, -n)),
            test = bars.at(-1 - n)!;
          if (
            pattern &&
            ["Hammer", "Bullish engulfing", "Morning star"].includes(
              pattern.name,
            ) &&
            Math.abs(test.low - floor.low) <= atr * 0.5 &&
            bars.slice(-n).every((x) => x.low >= floor.low - atr * 0.5) &&
            b.close > test.high &&
            (s.relative ?? 0) > 1 &&
            b.close > s.ema50!
          ) {
            trigger = true;
            stop = Math.min(test.low, floor.low) - atr * 0.5;
            break;
          }
        }
  }
  return {
    trigger,
    level: b.close,
    stop: stop ? Math.floor(stop * 20) / 20 : null,
    objective: objective ? Math.floor(objective * 20) / 20 : null,
    relative: s.relative,
    trend,
  };
}
export type State =
  "BUY" | "WAIT" | "HOLD" | "REVIEW" | "SELL / EXIT" | "INSUFFICIENT DATA";
export type Case = {
  symbol: string;
  asOf: string;
  horizon: "Swing" | "Long-term";
  held: boolean;
  fresh: boolean;
  breach: boolean;
  material: boolean;
  confirmed: boolean;
  eligible: boolean;
  open: number;
};
export function decide(c: Case) {
  const plan = sizing(c.open, 485, 535, 1, 1000, 50000, 50000);
  const swing = c.horizon === "Swing";
  let state: State, reason: string;
  if (!c.fresh) {
    state = "INSUFFICIENT DATA";
    reason = "Missing current close or verified reporting evidence.";
  } else if (c.held && c.breach) {
    state = "SELL / EXIT";
    reason = swing
      ? "Original risk threshold crossed. No sale executed."
      : "A filing confirms loss of the licence required by the thesis.";
  } else if (c.held && c.material) {
    state = "REVIEW";
    reason = "Verify the new disclosure against the original plan.";
  } else if (c.held) {
    state = "HOLD";
    reason = "The original conditions still hold.";
  } else if (
    !c.eligible ||
    !c.confirmed ||
    c.material ||
    (swing && (!plan?.valid || c.open < 500))
  ) {
    state = "WAIT";
    reason = !c.eligible
      ? "Upcoming results block a new entry."
      : c.material
        ? "Unresolved evidence."
        : !c.confirmed
          ? "Confirmation absent."
          : "Opening price fails the entry or reward requirement.";
  } else {
    state = "BUY";
    reason = swing
      ? "Confirmed close and acceptable next open."
      : "Business, cash quality and chosen valuation discount pass.";
  }
  return {
    confirmed: c.confirmed,
    symbol: c.symbol,
    exchange: "Fictional NSE",
    horizon: c.horizon,
    asOf: c.asOf,
    fresh: c.fresh,
    strategy: swing ? "Support reversal v1" : "Thesis v1",
    position: c.held,
    state,
    reason,
    against: swing
      ? "A gap can exceed the risk budget."
      : "Cash conversion can weaken.",
    checks: [
      ["Fresh inputs", c.fresh],
      ["Entry eligibility", c.eligible],
      ["Confirmation", c.confirmed],
      ["Unresolved evidence absent", !c.material],
      ...(swing
        ? [["Next open within plan", !!plan?.valid && c.open >= 500]]
        : []),
    ],
    trigger: swing
      ? "Next open at or above ₹500 with ratio ≥ 1.5"
      : "Verified quality and valuation conditions",
    invalidation: swing
      ? "₹485 threshold"
      : "Confirmed loss of required licence",
    objective: swing
      ? "₹535 pre-existing resistance"
      : "No fixed target for this thesis",
    expiry: swing ? "Next session only" : "Next reporting date",
    risk: swing && c.fresh ? plan : null,
    review: swing ? "Next completed session" : "Next quarterly filing",
    sources: ["Fictional training case v1"],
  };
}
export function trail(original: number, proposed: number) {
  return Math.max(original, proposed);
}
