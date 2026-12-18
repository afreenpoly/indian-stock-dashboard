"use client";
import { useState } from "react";
import { topics, topic } from "@/lib/news";
import { ist } from "@/lib/format";
export function Stories({ symbol }: { symbol: string }) {
  const [filter, set] = useState("All"),
    [expanded, expand] = useState(false);
  const items = [
    "Quarterly earnings statement published",
    "Board announces dividend record date",
    "Director appointment filed",
    "Regulatory update from the company",
    "Distribution contract renewed",
    "Annual meeting notice",
  ]
    .map((title, i) => ({
      title,
      date: new Date(Date.UTC(2026, 2, 31 - i, 9)).toISOString(),
      source: i % 2 ? "Sample Gazette" : "Example Exchange",
      label: i % 2 ? "News" : "Filing",
      topic: topic(title),
    }))
    .filter((x) => filter === "All" || x.topic === filter);
  return (
    <section>
      <div className="row justify-between">
        <h2>News and filings</h2>
        <select
          aria-label="Topic"
          value={filter}
          onChange={(e) => set(e.target.value)}
        >
          {["All", ...topics].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <small>
        {symbol} · Fictional · Last checked {ist("2026-03-31T10:00:00Z")}
      </small>
      {items.slice(0, expanded ? items.length : 5).map((x) => (
        <details key={x.title}>
          <summary>{x.title}</summary>
          <p>
            {x.label} · {x.source} · {ist(x.date)} · {x.topic}
          </p>
          <p>Illustrative metadata only. No real filing or publisher link.</p>
        </details>
      ))}
      <button onClick={() => expand(!expanded)}>
        {expanded ? "Show latest five" : "View all"}
      </button>
    </section>
  );
}
