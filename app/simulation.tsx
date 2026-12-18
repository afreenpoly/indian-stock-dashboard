import { decide, type Case } from "@/lib/decision";
const preset: Case = {
  symbol: "EXAMPLE",
  asOf: "2026-03-31 15:30 IST",
  horizon: "Swing",
  held: false,
  fresh: true,
  breach: false,
  material: false,
  confirmed: true,
  eligible: true,
  open: 500,
};
const cases: Record<string, Partial<Case>> = {
  "Unconfirmed reversal": { confirmed: false },
  "Confirmed setup": {},
  "Opening gap": { open: 515 },
  "Plan intact": { held: true },
  "New evidence": { held: true, material: true },
  "Risk threshold crossed": { held: true, breach: true, eligible: false },
  "Missing data": { fresh: false },
  "Quality and value pass": { horizon: "Long-term" },
  "Licence loss confirmed": { held: true, breach: true, horizon: "Long-term" },
};
export function Simulation({ scenario }: { scenario?: string }) {
  const name =
    scenario && Object.hasOwn(cases, scenario)
      ? scenario
      : "Unconfirmed reversal";
  const r = decide({ ...preset, ...cases[name] });
  return (
    <section>
      <h2>Fictional decision lab · Example Industries</h2>
      <p>
        Independent training examples with a fixed ₹1,000 simulated budget.
        These assumptions are separate from the chart and your account.
      </p>
      <form className="row">
        <label>
          Training case
          <select name="scenario" defaultValue={name}>
            {Object.keys(cases).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <button>Run case</button>
      </form>
      <h2>
        {r.state} · {r.horizon}
      </h2>
      <p>
        {r.reason} {r.against}
      </p>
      <small>
        {r.asOf} · {r.strategy} · {r.fresh ? "Frozen example" : "Stale"} ·{" "}
        {r.position ? "Position open" : "No position"}
      </small>
      {!r.confirmed && (
        <p>
          A hammer formed near support. Volume reached 0.8× its recent average
          and the next candle closed below the hammer high. Wait for a close
          above that high with above-average volume within three sessions.
        </p>
      )}
      {r.risk && (
        <p>
          Risk ₹{r.risk.risk} per unit · Reward ₹{r.risk.reward} · Ratio{" "}
          {r.risk.ratio.toFixed(3)} · {r.state === "BUY" ? r.risk.quantity : 0}{" "}
          simulated new units. At ₹500 the ratio is 34/16. A ₹515 gap changes it
          to 19/31, below the 1.5 minimum.
        </p>
      )}
      <details>
        <summary>Checks and invalidation</summary>
        {r.checks.map(([k, v]) => (
          <p key={String(k)}>
            {k} · {v ? "Pass" : "Fail"}
          </p>
        ))}
        <p>
          {r.trigger} · {r.invalidation} · {r.objective} · Expires {r.expiry} ·
          Review {r.review}
        </p>
        <p>
          Risk equals entry minus stop plus ₹1 costs. Reward equals objective
          minus entry minus costs. Divide the budget by risk and round down,
          subject to cash and exposure caps. Stops cannot guarantee a fill.
        </p>
      </details>
      <details>
        <summary>Common mistakes</summary>
        <p>
          Chasing gaps changes the payoff. Low RSI alone does not prove value
          and high RSI alone does not require an exit. Revisit the business
          before averaging down. A low P/E can reflect falling earnings. Keep
          the original risk limit, include fees and test the thesis
          independently of your purchase price. Verify headlines in filings.
          Correlated holdings can fall together.
        </p>
      </details>
    </section>
  );
}
