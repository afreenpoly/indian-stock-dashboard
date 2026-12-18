import { z } from "zod";
export const listing = z.object({
  issuer: z.string(),
  name: z.string(),
  isin: z.string(),
  symbol: z.string(),
  exchange: z.enum(["NSE", "BSE"]),
  aliases: z.array(z.string()),
  tick: z.number().positive(),
  currency: z.string(),
  suspended: z.boolean(),
  circuit: z.tuple([z.number(), z.number()]).optional(),
});
export type Listing = z.infer<typeof listing>;
export const examples: Listing[] = ["EXAMPLE", "ORCHID", "RIVER"].flatMap(
  (symbol, i) =>
    (["NSE", "BSE"] as const).map((exchange) => ({
      issuer: symbol,
      name: ["Example Industries", "Orchid Textiles", "River Ceramics"][i],
      isin: "DEMO0000000" + i,
      symbol: exchange === "NSE" ? symbol : String(800000 + i),
      exchange,
      aliases: [symbol],
      tick: 0.05,
      currency: "INR",
      suspended: false,
    })),
);
export const lookup = (all: Listing[], q: string) =>
  all.filter((x) =>
    [x.name, x.symbol, x.exchange, x.isin, ...x.aliases].some((k) =>
      k.toLowerCase().includes(q.trim().toLowerCase()),
    ),
  );
export const bar = z
  .object({
    date: z.iso.date(),
    open: z.number().positive(),
    close: z.number().positive(),
    high: z.number().positive(),
    low: z.number().positive(),
    volume: z.number().nonnegative(),
    complete: z.boolean(),
  })
  .refine(
    (b) =>
      b.low <= Math.min(b.open, b.close) && b.high >= Math.max(b.open, b.close),
  );
export type Bar = z.infer<typeof bar>;
export type EventFact = { effective: string; known: string; factor: number };
export type Session = { date: string; publish: string; weekEnds: boolean };
export function series(
  raw: Bar[],
  calendar: Session[],
  actions: EventFact[],
  asOf: string,
) {
  const due = calendar.filter((x) => Date.parse(x.publish) <= Date.parse(asOf));
  const expected = new Set(due.map((x) => x.date));
  const bars = raw
    .map((x) => bar.parse(x))
    .filter((x) => x.complete && expected.has(x.date));
  const last = due.at(-1)?.date;
  const adjusted = bars.map((b, i) => {
    if (i && b.date <= bars[i - 1].date)
      throw Error("Repeated or unordered session");
    const f = actions
      .filter(
        (a) =>
          Date.parse(a.known) <= Date.parse(asOf) &&
          a.effective > b.date &&
          last &&
          a.effective <= last,
      )
      .reduce((v, a) => v * z.number().positive().parse(a.factor), 1);
    expected.delete(b.date);
    return {
      ...b,
      open: b.open / f,
      close: b.close / f,
      high: b.high / f,
      low: b.low / f,
      volume: b.volume * f,
      factor: f,
    };
  });
  return {
    adjusted,
    missing: [...expected],
    stale: !last || !!expected.size,
    last,
  };
}
export function weekly(bars: Bar[], calendar: Session[]) {
  const ends = new Set(calendar.filter((c) => c.weekEnds).map((c) => c.date));
  const out: Bar[] = [];
  let week: Bar | undefined;
  for (const b of bars) {
    if (!b.complete) continue;
    week = week
      ? {
          ...week,
          date: b.date,
          high: Math.max(week.high, b.high),
          low: Math.min(week.low, b.low),
          close: b.close,
          volume: week.volume + b.volume,
        }
      : b;
    if (ends.has(b.date)) {
      out.push(week);
      week = undefined;
    }
  }
  return out;
}
export interface Adapter<T> {
  load(symbol: string, from: string): Promise<T[]>;
}
export type Feeds = {
  instruments: Adapter<Listing>;
  bars: Adapter<Bar>;
  calendar: Adapter<Session>;
  actions: Adapter<EventFact>;
  statements: Adapter<Record<string, string>>;
  marks: Record<
    "benchmark" | "nav" | "metal" | "fx",
    Adapter<{ date: string; value: string }>
  >;
  headlines: Record<
    "news" | "filings",
    Adapter<{ published: string; title: string; url: string }>
  >;
};
export function twelve(
  key: string,
  exchange: "NSE" | "BSE",
  completed: Set<string>,
): Adapter<Bar> {
  return {
    async load(symbol, from) {
      const params = new URLSearchParams({
        symbol,
        exchange,
        interval: "1day",
        adjust: "none",
        order: "asc",
        start_date: from,
        outputsize: "5000",
      });
      const r = await fetch(
        "https://api.twelvedata.com/time_series?" + params,
        {
          headers: { Authorization: "apikey " + key },
          signal: AbortSignal.timeout(9000),
          cache: "no-store",
        },
      );
      if (!r.ok) throw Error("Price provider unavailable");
      const data = await r.json();
      if (
        data.meta?.symbol !== symbol ||
        data.meta?.currency !== "INR" ||
        data.meta?.exchange !== exchange ||
        !Array.isArray(data.values)
      )
        throw Error("Verify listing and feed coverage");
      return data.values.map((v: Record<string, string>) =>
        bar.parse({
          date: v.datetime,
          open: +v.open,
          close: +v.close,
          low: +v.low,
          high: +v.high,
          volume: v.volume == null ? NaN : +v.volume,
          complete: completed.has(v.datetime),
        }),
      );
    },
  };
}
