"use client";
import { OtherAssets } from "./assets";
import { assets } from "@/lib/assets";
import { useState } from "react";
import {
  trade,
  ledger,
  preview,
  template,
  csvOut,
  type Entry,
} from "@/lib/ledger";
import { active, update } from "@/lib/transactions";
import type { Item } from "@/lib/schema";
import { send } from "./access";
import { money } from "@/lib/format";
export function download(text: string, name = "transactions.csv") {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(["\ufeff" + text], { type: "text/csv" }),
  );
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
const today = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
export function Portfolio({
  data,
  demo,
  add,
  filter,
}: {
  data: Item[];
  demo: boolean;
  add: boolean;
  filter: string;
}) {
  const [rows, setRows] = useState(data),
    [editing, edit] = useState<Partial<Entry> | null>(add ? {} : null),
    [msg, set] = useState(""),
    [csv, read] = useState(""),
    [mapping, map] = useState(""),
    [account, choose] = useState(""),
    [query, search] = useState(filter),
    [sort, order] = useState("Value");
  const entries = active(rows),
    book = ledger(entries);
  const selected = book.positions
    .filter(
      (h) =>
        (!account || h.account === account) &&
        [
          h.type,
          h.asset,
          h.isin,
          h.account,
          h.sector || "Unknown",
          h.issuer,
          h.liquidity || "Unknown",
        ]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Value"
        ? Number(b.value) - Number(a.value)
        : a.asset.localeCompare(b.asset),
    );
  let parsed: ReturnType<typeof preview> = [],
    problem = "";
  try {
    if (csv)
      parsed = preview(
        csv,
        Object.fromEntries(mapping.split(",").map((x) => x.trim().split("="))),
        entries,
      );
  } catch {
    problem = "Invalid CSV. Check headers and field counts.";
  }
  async function save(values: unknown[], reverse: string[] = []) {
    try {
      const input = {
        action: "change" as const,
        entries: values.map((x) => trade.parse(x)),
        reverse,
      };
      const items = update(rows, input);
      if (!demo) {
        await send("private", input);
        location.reload();
        return;
      }
      setRows([...rows, ...items]);
      edit(null);
      read("");
      set("Saved to this sample only.");
    } catch (e) {
      set(e instanceof Error ? e.message : "Check values or retry.");
    }
  }
  function field(
    k: keyof Entry,
    label: string,
    value = "",
    options?: string[],
  ) {
    return (
      <label key={k}>
        {label}
        {options ? (
          <select name={k} defaultValue={editing?.[k] ?? value}>
            {options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ) : (
          <input
            name={k}
            type={k === "date" ? "date" : "text"}
            defaultValue={editing?.[k] ?? value}
            required={["asset", "account", "date", "price", "units"].includes(
              k,
            )}
          />
        )}
      </label>
    );
  }
  return (
    <>
      <section>
        <div className="row">
          <button className="primary" onClick={() => edit({})}>
            Record transaction
          </button>
          <button
            disabled={!entries.length}
            onClick={() => download(csvOut(entries.map((x) => trade.parse(x))))}
          >
            Export CSV
          </button>
        </div>
        {editing && (
          <form
            key={editing.id ?? "new"}
            onSubmit={(e) => {
              e.preventDefault();
              save(
                [Object.fromEntries(new FormData(e.currentTarget))],
                editing.id ? [editing.id] : [],
              );
            }}
          >
            <div className="grid2">
              {field("asset", "Investment name")}
              {field("account", "Account", "Main")}
              {field("type", "Asset class", "Equity", [
                "Equity",
                "ETF",
                "Fund",
                "Cash",
              ])}
              {field("action", "Transaction", "Purchase", [
                "Purchase",
                "Opening",
                "Contribution",
                "Withdrawal",
                "Sale",
                "Income",
                "Reinvest",
                "Mark",
                "Transfer",
                "Split",
                "Bonus",
                "Rights",
                "Merger",
                "Fee",
                "Tax",
                "Redemption",
                "Maturity",
              ])}
              {field("date", "Date", today())}
              {field("units", "Units or split factor", "1")}
              {field("price", "Price per unit or amount (₹)")}
              {field("fees", "Fees (₹)", "0")}
              {field("funding", "Pay from", "External", ["External", "Cash"])}
              {field("destination", "Transfer account or merged name")}
              {field("isin", "ISIN")}
              {field("reference", "Statement reference")}
              {field("scheme", "Fund scheme code")}
              {field("plan", "Plan", "Direct", ["Direct", "Regular"])}
              {field("option", "Option", "Growth", ["Growth", "IDCW"])}
              {field("activity", "Activity", "Delivery", [
                "Delivery",
                "Intraday",
                "Derivative",
              ])}
              {field("sector", "Sector")}
              {field("issuer", "Issuer")}
              {field("liquidity", "Liquidity")}
              {field("note", "Note")}
            </div>
            <p>
              External purchases include a matching contribution. For cash enter
              one unit. For a split enter new units per old unit and zero price.
              For a bonus enter extra units per old unit. Record only executed
              instalments.
            </p>
            <div className="row">
              <button className="primary">Save transaction</button>
              <button type="button" onClick={() => edit(null)}>
                Cancel
              </button>
            </div>
          </form>
        )}
        <details>
          <summary>Import CSV</summary>
          <button onClick={() => download(template, "template.csv")}>
            Download template
          </button>
          <label>
            Statement
            <input
              type="file"
              accept=".csv"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) read(await f.text());
              }}
            />
          </label>
          <label>
            Map columns, for example Stock=asset,Qty=units
            <input value={mapping} onChange={(e) => map(e.target.value)} />
          </label>
          {problem}
          {parsed.map((x, i) => (
            <p key={i}>
              {x.error ??
                [
                  x.trade?.asset,
                  x.trade?.action,
                  x.trade?.scheme,
                  x.duplicate ? "Duplicate" : "Ready",
                ].join(" · ")}
            </p>
          ))}
          {parsed.length > 0 && (
            <button
              disabled={
                parsed.some((x) => x.error) || parsed.every((x) => x.duplicate)
              }
              onClick={() =>
                save(parsed.filter((x) => !x.duplicate).map((x) => x.trade))
              }
            >
              Import valid statement
            </button>
          )}
        </details>
        <p role="status">{msg}</p>
      </section>
      <OtherAssets
        query={query}
        rows={rows}
        account={account}
        demo={demo}
        setRows={setRows}
      />
      <section>
        <h2>Holdings</h2>
        <div className="row">
          <select aria-label="Account" onChange={(e) => choose(e.target.value)}>
            <option value="">All accounts</option>
            {[
              ...new Set([
                ...entries.map((x) => x.account),
                ...book.cash.keys(),
                ...assets(rows).map((x) => x.account),
              ]),
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <input
            aria-label="Filter"
            placeholder="Filter holdings"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <select aria-label="Sort" onChange={(e) => order(e.target.value)}>
            <option>Value</option>
            <option>Name</option>
          </select>
        </div>
        {[...book.cash]
          .filter(
            ([a]) =>
              (!account || a === account) &&
              ("cash liquid " + a).toLowerCase().includes(query.toLowerCase()),
          )
          .map(([a, c]) => (
            <p key={a}>
              {a} · Cash {money(+c)}
            </p>
          ))}
        {!selected.length && <p>No matching entries.</p>}
        {selected.map((h, i) => (
          <details key={i}>
            <summary>
              {h.asset} · {h.account} · {h.units.toString()} units ·{" "}
              {h.value ? money(+h.value) : "Unpriced"}
            </summary>
            <p>
              {h.basis} {h.marked} · Cost {money(+h.cost)} · Realized{" "}
              {money(+h.realized)} · Unrealized{" "}
              {h.unrealized ? money(+h.unrealized) : "—"} · Income{" "}
              {money(+h.income)} · Charges {money(+h.charges)}
            </p>
            {h.lots.map((l, j) => (
              <p key={j}>
                Lot {l.date} · {l.units.toString()} units · {money(+l.cost)}
              </p>
            ))}
            {h.history.map((t) => (
              <div className="row" key={t.id}>
                {t.date} {t.action} {t.units} × {money(t.price)} {t.note}
                <button
                  onClick={() => {
                    edit(t);
                    window.scrollTo(0, 0);
                  }}
                >
                  Edit
                </button>
                <button onClick={() => save([], [t.id])}>Reverse</button>
              </div>
            ))}
          </details>
        ))}
        <details>
          <summary>Activity and undo</summary>
          {rows
            .filter((r) => ["trade", "reverse"].includes(r.kind))
            .map((r) => (
              <p key={r.id}>
                {r.kind} {String(r.body.asset ?? r.ref)} · {r.created}{" "}
                {r.batch && entries.some((t) => t.id === r.id) && (
                  <button
                    onClick={() =>
                      save(
                        [],
                        entries
                          .filter(
                            (t) =>
                              rows.find((x) => x.id === t.id)?.batch ===
                              r.batch,
                          )
                          .map((t) => t.id),
                      )
                    }
                  >
                    Undo batch
                  </button>
                )}
              </p>
            ))}
        </details>
      </section>
    </>
  );
}
