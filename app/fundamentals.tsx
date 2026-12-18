"use client";
import { useState } from "react";
import { ratios, dcf, sampleReports, assumptions } from "@/lib/finance";
import { money } from "@/lib/format";
export function Fundamentals() {
  const [quarterly, toggle] = useState(false),
    [a, edit] = useState(assumptions),
    [industry, set] = useState("industrial");
  const reports = sampleReports(quarterly),
    last = sampleReports().at(-1)!,
    model = dcf(last, a, 500, industry);
  return (
    <section>
      <h2>Business and valuation</h2>
      <p>
        Fictional case · A manufacturer relies on repeat component sales.
        Customer concentration and input costs could weaken margins. Revenue
        rose while receivables grew faster. Check the next cash flow statement.
      </p>
      <div className="row">
        <button onClick={() => toggle(!quarterly)}>
          {quarterly ? "Show annual" : "Show quarterly"}
        </button>
        Consolidated · ₹ crore except EPS
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "Period",
                "Known",
                "Revenue",
                "PAT",
                "EPS",
                "CFO",
                "Capex",
                "YoY",
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {reports.map((r, i) => {
              const prev = reports[i - (quarterly ? 4 : 1)];
              return (
                <tr key={r.period}>
                  <td>{r.period}</td>
                  <td>{r.known}</td>
                  <td>{r.revenue}</td>
                  <td>{r.pat.toFixed(1)}</td>
                  <td>{(r.pat / r.shares).toFixed(2)}</td>
                  <td>{r.cfo.toFixed(1)}</td>
                  <td>{r.capex}</td>
                  <td>
                    {prev
                      ? ((r.revenue / prev.revenue - 1) * 100).toFixed(1) + "%"
                      : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <details>
        <summary>Quality and fictional industry peer</summary>
        <p>
          Annual ratios use period-end balances, sales-based days and a ₹500
          price. ROE equals net margin × asset turnover × leverage. Cash
          conversion is CFO divided by PAT. Negative valuation denominators are
          omitted.
        </p>
        <table>
          <thead>
            <tr>
              <th>Ratio</th>
              <th>Company</th>
              <th>Peer</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(ratios(last, 500)).map(([k, v]) => (
              <tr key={k}>
                <td>{k}</td>
                <td>{v?.toFixed(2) ?? "—"}</td>
                <td>
                  {ratios(sampleReports(false, 0.87).at(-1)!, 500)[
                    k as keyof ReturnType<typeof ratios>
                  ]?.toFixed(2) ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      <details>
        <summary>Valuation scenarios · assumptions</summary>
        <label>
          Industry
          <select value={industry} onChange={(e) => set(e.target.value)}>
            <option>industrial</option>
            <option>bank</option>
          </select>
        </label>
        <div className="grid2">
          {Object.entries(a).map(([k, v]) => (
            <label key={k}>
              {k} {k === "claims" ? "₹ crore" : "%"}
              <input
                type="number"
                step="any"
                value={Number((v * (k === "claims" ? 1 : 100)).toFixed(4))}
                onChange={(e) =>
                  edit({
                    ...a,
                    [k]: +e.target.value / (k === "claims" ? 1 : 100),
                  })
                }
              />
            </label>
          ))}
        </div>
        <p>
          FCFF = after-tax EBIT + depreciation − capex − change in operating
          working capital. Year six uses stable growth g. Terminal value divides
          year six FCFF by WACC minus g. Discount five years, subtract debt and
          claims, add cash and divide by diluted shares.
        </p>
        {model ? (
          <>
            <p>
              Base {money(model.value)} · Terminal share{" "}
              {(100 * model.terminalShare).toFixed(1)}% · Margin of safety{" "}
              {(100 * model.safety).toFixed(1)}% (value minus ₹500, divided by
              value).
            </p>
            {[-0.01, 0, 0.01].map((offset) => (
              <p key={offset}>
                WACC {((a.wacc + offset) * 100).toFixed(1)}% ·{" "}
                {[-0.01, 0, 0.01]
                  .map((g) => {
                    const v = dcf(
                      last,
                      { ...a, wacc: a.wacc + offset, g: a.g + g },
                      500,
                    );
                    return (
                      " g " +
                      ((a.g + g) * 100).toFixed(1) +
                      "% → " +
                      (v ? money(v.value) : "—")
                    );
                  })
                  .join(" · ")}
              </p>
            ))}
            {[-0.02, 0, 0.02].map((x, i) => {
              const v = dcf(
                last,
                { ...a, growth: a.growth + x, margin: a.margin + x },
                500,
              );
              return (
                <p key={i}>
                  {["Bear", "Base", "Bull"][i]} · Growth and margin {x * 100} pp
                  · {v ? money(v.value) : "Unavailable"}
                </p>
              );
            })}
          </>
        ) : (
          <p>
            Unsupported valuation. Check WACC exceeds stable growth, positive
            cash flow and industry. Banks require lender-specific metrics.
          </p>
        )}
      </details>
    </section>
  );
}
