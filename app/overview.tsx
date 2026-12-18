"use client";
import { useState } from "react";
import Link from "next/link";
import {
  LineChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
} from "recharts";
import { summary, scenario, allocation } from "@/lib/analytics";
import { money } from "@/lib/format";
import { csvOut } from "@/lib/ledger";
import { valuation } from "@/lib/assets";
import { download } from "./portfolio";
import type { Item } from "@/lib/schema";
const palette = [
  "#17695a",
  "#d9a345",
  "#7694c8",
  "#866ba1",
  "#db876f",
  "#80928c",
];
export function Overview({
  rows,
  demo,
  today,
}: {
  rows: Item[];
  demo: boolean;
  today: string;
}) {
  const [by, group] = useState<Parameters<typeof allocation>[1]>("group"),
    [shock, setShock] = useState(-10),
    [target, setTarget] = useState(0),
    [goal, setGoal] = useState(0),
    [year, setYear] = useState(
      Number(today.slice(0, 4)) - (today.slice(5, 7) < "04" ? 1 : 0),
    ),
    [inflation, inflate] = useState(0),
    [years, term] = useState(1);
  const d = summary(rows, demo ? "2026-03-31" : today);
  const slices = allocation(d, by).map((x, i) => ({
      ...x,
      fill: palette[i % palette.length],
    })),
    base = demo ? "/demo" : "";
  const link = (key: string) =>
    base + "/portfolio?filter=" + encodeURIComponent(key);
  const reports = d.book.sales
    .filter((x) => x.date >= year + "-04-01" && x.date < year + 1 + "-04-01")
    .map((s) => ({
      ...s,
      days: (Date.parse(s.date) - Date.parse(s.acquired)) / 86400000,
    }));
  if (!d.last)
    return (
      <section>
        <h2>Start tracking</h2>
        <Link href="/portfolio?add=1">Add my first investment</Link>
        <Link href="/portfolio">Import CSV</Link>
        <Link href="/demo">Explore a sample</Link>
      </section>
    );
  return (
    <>
      <section>
        <small>Net value · Latest entries through {d.last.day}</small>
        <strong className="total">{money(+d.total)}</strong>
        {d.incomplete && (
          <div className="notice">
            Partial valuation or incomplete history. Missing marks are excluded.
            Returns unavailable.
          </div>
        )}
        <div className="row" style={{ gap: "14px 6%" }}>
          {[
            [
              "Change since prior snapshot",
              d.change === null ? "—" : money(d.change),
            ],
            ["Net contributions", d.incomplete ? "—" : money(+d.contributed)],
            ["Total gain", d.incomplete ? "—" : money(+d.gain)],
            [
              d.method,
              d.annual === null ? "—" : (100 * d.annual).toFixed(2) + "%",
            ],
          ].map(([key, value]) => (
            <div key={key}>
              <small>{key}</small>
              <h2>{value}</h2>
            </div>
          ))}
        </div>
        <details>
          <summary>How to read these figures</summary>Entries and dated marks
          are the source. Net value includes cash and subtracts liabilities.
          Gain removes net contributions. Snapshot change removes new external
          flows. Marks carried forward may be old. Single-flow CAGR uses
          compound growth. XIRR solves dated net present value at actual days /
          365. A dash means less than one year, incomplete history or no stable
          unique rate.
        </details>
      </section>
      <div className="grid2">
        <section>
          <h2>Performance</h2>
          <p>● Value　┄ Contributions</p>
          <div style={{ height: 228 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={d.timeline}>
                <XAxis
                  dataKey="day"
                  tickFormatter={(s) => String(s).slice(2, 7)}
                  minTickGap={22}
                  tick={{ fontSize: 12 }}
                />
                <YAxis
                  domain={["auto", "auto"]}
                  width={48}
                  tickFormatter={(t) => "₹" + Math.round(t / 1000) + "k"}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip formatter={(v) => money(Number(v))} />
                <Line
                  dataKey="value"
                  stroke={palette[0]}
                  strokeWidth={3}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  dataKey="contributed"
                  stroke="#8b7551"
                  strokeDasharray="5 4"
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <details>
            <summary>Valuation history</summary>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Value</th>
                    <th>Contributed</th>
                  </tr>
                </thead>
                <tbody>
                  {d.timeline.map((x) => (
                    <tr key={x.day}>
                      <td>{x.day}</td>
                      <td>{money(x.value)}</td>
                      <td>{money(x.contributed)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>
        <section>
          <div className="row justify-between">
            <h2>Allocation</h2>
            <select
              aria-label="Group by"
              value={by}
              onChange={(e) => group(e.target.value as typeof by)}
            >
              {["group", "account", "sector", "issuer", "liquidity"].map(
                (x) => (
                  <option key={x} value={x}>
                    {x === "group" ? "Asset class" : x}
                  </option>
                ),
              )}
            </select>
          </div>
          <div style={{ height: 156 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="value"
                  innerRadius={52}
                  outerRadius={74}
                  paddingAngle={2}
                  isAnimationActive={false}
                  onClick={(_, i) =>
                    window.location.assign(link(slices[i].name))
                  }
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <table>
            <thead>
              <tr>
                <th>Group</th>
                <th>Value</th>
                <th>Weight</th>
              </tr>
            </thead>
            <tbody>
              {slices.map((s) => (
                <tr key={s.name}>
                  <td>
                    <span style={{ color: s.fill }}>● </span>
                    <Link href={link(s.name)}>{s.name}</Link>
                  </td>
                  <td>{money(s.value)}</td>
                  <td>{s.pct.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <small>
            Positive assets {money(+d.denominator)} · Marks over 30 days old{" "}
            {money(+d.stale)}
          </small>
        </section>
      </div>
      <div className="grid2">
        <section>
          <h2>Concentration</h2>
          <p>
            Top five ·{" "}
            {d.denominator.gt(0)
              ? (
                  (d.positive
                    .slice(0, 5)
                    .reduce((s, x) => s + Number(x.value), 0) *
                    100) /
                  +d.denominator
                ).toFixed(1)
              : 0}
            %
          </p>
          {d.lines.map((x, i) => (
            <p key={i}>
              <Link href={link(x.name)}>{x.name}</Link>
              {x.value ? money(+x.value) : "Unpriced"} · {x.basis} {x.date}
            </p>
          ))}
        </section>
        <section>
          <h2>Maturities and contracts</h2>
          {d.other
            .filter((x) => x.maturity)
            .sort((a, b) => a.maturity.localeCompare(b.maturity))
            .map((x) => (
              <p key={x.id}>
                {x.maturity} · {x.name}{" "}
                {x.family === "Derivative"
                  ? "Exposure " + money(+valuation(x).exposure)
                  : ""}
              </p>
            ))}
          <small>Contract exposure is shown separately from net wealth.</small>
        </section>
      </div>
      <section>
        <details>
          <summary>Try a scenario or goal</summary>
          <div className="grid2">
            {(
              [
                ["Equity change %", shock, setShock],
                ["Target equity %", target, setTarget],
                ["Goal today ₹", goal, setGoal],
                ["Inflation %", inflation, inflate],
                ["Years", years, term],
              ] as const
            ).map(([name, v, f]) => (
              <label key={name}>
                {name}
                <input
                  type="number"
                  value={v}
                  onChange={(e) => f(+e.target.value)}
                />
              </label>
            ))}
          </div>
          <p>
            Equity-only scenario {money(+scenario(d, "Equity", shock))} ·
            Difference {money(+scenario(d, "Equity", shock).minus(d.total))}.
            Other assets held fixed. This is a scenario, not a forecast.
          </p>
          <p>
            Equity weight minus target{" "}
            {(
              (allocation(d, "group").find((x) => x.name === "Equity")?.pct ??
                0) - target
            ).toFixed(2)}{" "}
            percentage points.{" "}
            {goal > 0 &&
              "Goal progress " +
                (
                  (+d.total / goal / Math.pow(1 + inflation / 100, years)) *
                  100
                ).toFixed(1) +
                "%"}
          </p>
        </details>
        <details>
          <summary>Risk and financial-year report</summary>
          <p>
            Risk and benchmark comparisons require aligned, flow-adjusted
            observations. Manual stale marks cannot establish volatility.
          </p>
          <label>
            Financial year starting April
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(+e.target.value)}
            />
          </label>
          <button
            disabled={!reports.length}
            onClick={() => download(csvOut(reports), "disposals.csv")}
          >
            Export {reports.length} FIFO disposals
          </button>
          <p>
            Actual charges only. Ask a chartered accountant about tax treatment.
          </p>
        </details>
      </section>
    </>
  );
}
