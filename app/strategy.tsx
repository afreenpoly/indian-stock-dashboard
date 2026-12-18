import { strategies, setup, sizing } from "@/lib/decision";
import { fictional } from "@/lib/fixtures";
import { money } from "@/lib/format";
export function Strategies({ symbol }: { symbol: string }) {
  const bars = fictional(symbol);
  return (
    <section>
      <details>
        <summary>Compare four swing rules · fictional close</summary>
        <p>
          These experimental rules use completed daily candles through{" "}
          {bars.at(-1)?.date}. A setup can only be checked at the next tradable
          open. No forecast or order is generated.
        </p>
        {strategies.map((name) => {
          const s = setup(bars, name);
          if (!s) return <p key={name}>{name} · Insufficient history</p>;
          const plan =
            s.stop && s.objective
              ? sizing(s.level, s.stop, s.objective, 1, 1000, 50000, 50000)
              : null;
          const reason = !s.trigger
            ? "Trigger absent"
            : !s.objective
              ? "No pre-existing objective"
              : !plan?.valid
                ? "Insufficient reward after costs"
                : "Await next open and recheck risk";
          return (
            <div key={name}>
              <h3>
                {name} · {reason}
              </h3>
              <p>
                Close {money(s.level)} · Relative volume{" "}
                {s.relative?.toFixed(2) ?? "unknown"}× · Rising EMA50 and EMA20
                above EMA50 {s.trend ? "yes" : "no"}
              </p>
              {s.trigger && (
                <p>
                  Invalidation {s.stop ? money(s.stop) : "unknown"} · Objective{" "}
                  {s.objective ? money(s.objective) : "unavailable"} · Reward /
                  risk {plan?.ratio.toFixed(2) ?? "unavailable"}
                </p>
              )}
            </div>
          );
        })}
        <p>
          Breakouts compare the prior 20 highs with 1.5× volume. Pullbacks test
          EMA20 and reclaim the previous high. Support reversals need
          confirmation within three sessions. Range reversals need a lower-band
          reclaim and RSI recovery through 30 in a weak trend. Stops use half an
          ATR as a buffer. Baseline minimum reward per unit of risk is 1.5.
        </p>
      </details>
    </section>
  );
}
