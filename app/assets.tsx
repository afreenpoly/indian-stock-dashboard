"use client";
import { useState } from "react";
import {
  types,
  families,
  asset,
  assets,
  assetRows,
  valuation,
  type Asset,
} from "@/lib/assets";
import { bondSchedule } from "@/lib/bonds";
import { money } from "@/lib/format";
import type { Item } from "@/lib/schema";
import { send } from "./access";
export function OtherAssets({
  rows,
  demo,
  setRows,
  account,
  query,
}: {
  rows: Item[];
  demo: boolean;
  setRows: (r: Item[]) => void;
  account: string;
  query: string;
}) {
  const [current, edit] = useState<(Partial<Asset> & { id?: string }) | null>(
      null,
    ),
    [error, set] = useState("");
  const family = current?.family ?? "Deposit";
  function field(
    key: Exclude<keyof Asset, "regularCoupons">,
    label: string,
    initial = "",
    opts?: string[],
  ) {
    return (
      <label>
        {label}
        {opts ? (
          <select name={key} defaultValue={current?.[key] ?? initial}>
            {opts.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ) : (
          <input
            name={key}
            type={
              ["start", "asOf", "maturity", "fxDate"].includes(key)
                ? "date"
                : "text"
            }
            defaultValue={current?.[key] ?? initial}
            required={["name", "start", "asOf", "account", "cost"].includes(
              key,
            )}
          />
        )}
      </label>
    );
  }
  async function save(input: unknown, previous?: string) {
    try {
      const change = {
        action: "asset" as const,
        value: input
          ? asset.parse({
              ...input,
              regularCoupons:
                (input as Record<string, unknown>).regularCoupons === "on",
            })
          : null,
        previous,
      };
      const next = assetRows(rows, change);
      if (!demo) {
        await send("private", change);
        location.reload();
        return;
      }
      setRows([...rows, ...next]);
      edit(null);
      set("");
    } catch {
      set(
        "Check dates, amounts and required contract fields. Deposits need maturity and rate. Derivatives need expiry and options need a strike.",
      );
    }
  }
  return (
    <section>
      <h2>Deposits and other assets</h2>
      <button onClick={() => edit({})}>Add FD or other asset</button>
      {current && (
        <form
          key={current.id ?? "new"}
          onSubmit={(e) => {
            e.preventDefault();
            save(Object.fromEntries(new FormData(e.currentTarget)), current.id);
          }}
        >
          <label>
            Category
            <select
              name="family"
              value={family}
              onChange={(e) =>
                edit({
                  id: current.id,
                  family: e.target.value as Asset["family"],
                })
              }
            >
              {families.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <div className="grid2" key={family}>
            {field("type", "Instrument", "", types[family])}
            {field("name", "Name or contract")}
            {field("account", "Account", "Main")}
            {field("start", "Start date")}
            {field("asOf", "Valuation date")}
            {field(
              "cost",
              family === "Derivative"
                ? "Entry price per unit"
                : "Cost or principal (₹)",
            )}
            {field(
              "mark",
              family === "Metal"
                ? "Rate per net gram"
                : family === "Bond" || family === "Derivative"
                  ? "Mark per unit"
                  : "Statement or manual value",
            )}
            {field("maturity", "Maturity, lock-in or expiry")}
            {family === "Deposit" && (
              <>
                {field("rate", "Annual rate (%)")}
                {field("periods", "Compounds per year", "4", [
                  "1",
                  "2",
                  "4",
                  "12",
                ])}
                {field("days", "Actual days divided by", "365", ["365", "360"])}
                {field("payout", "Interest handling", "Cumulative", [
                  "Cumulative",
                  "Paid out",
                ])}
              </>
            )}
            {family === "Metal" && (
              <>
                {field("units", "Net grams without stones", "1")}
                {field("purity", "Purity (karat or fineness)", "22")}
                {field("quoted", "Rate fineness (same scale)", "24")}
              </>
            )}
            {family === "Bond" && (
              <>
                {field("units", "Units", "1")}
                {field("face", "Face value")}
                {field("rate", "Coupon %")}
                {field("periods", "Coupon payments per year", "2", [
                  "1",
                  "2",
                  "4",
                  "12",
                ])}
                <label>
                  <input
                    type="checkbox"
                    name="regularCoupons"
                    defaultChecked={current.regularCoupons}
                  />{" "}
                  I verified fixed, regular coupons through maturity and full
                  redemption at face value.
                </label>
                {field("quote", "Price convention", "Dirty", [
                  "Dirty",
                  "Clean",
                ])}
                {field("accrued", "Total accrued interest")}
              </>
            )}
            {family === "Derivative" && (
              <>
                {field("units", "Lots", "1")}
                {field("multiplier", "Contract multiplier", "1")}
                {field("side", "Side", "Long", ["Long", "Short"])}
                {field("strike", "Strike")}
                {field("margin", "Separate collateral")}
                {field("settled", "Last settlement price")}
              </>
            )}
            {family === "Manual" && (
              <>
                {field("currency", "Mark currency", "INR")}
                {field("fx", "INR per foreign unit")}
                {field("fxDate", "FX date")}
              </>
            )}
            {field("paid", "Actual payouts")}
            {field("tax", "Withholding")}
            {field("note", "Source and terms")}
          </div>
          <p>
            Record each instalment separately. Include making charges in cost.
            For insurance use surrender value. Enter collateral here only if
            excluded from cash.
          </p>
          <button className="primary">Save asset</button>{" "}
          <button type="button" onClick={() => edit(null)}>
            Cancel
          </button>
        </form>
      )}
      <p role="status">{error}</p>
      {assets(rows)
        .filter(
          (a) =>
            (!account || a.account === account) &&
            [
              a.name,
              a.type,
              a.family,
              a.account,
              a.maturity || "Unknown",
              "Unknown",
            ]
              .join(" ")
              .toLowerCase()
              .includes(query.toLowerCase()),
        )
        .map((a) => {
          const v = valuation(a),
            bond = bondSchedule(a);
          return (
            <details key={a.id}>
              <summary>
                {a.name} · {a.type} · {v.value ? money(+v.value) : "Unpriced"}
              </summary>
              <p>
                {v.basis} · {a.asOf} · {a.note}
              </p>
              {a.family === "Bond" && (
                <details>
                  <summary>
                    Yield to maturity ·{" "}
                    {bond?.yieldRate != null
                      ? (bond.yieldRate * 100).toFixed(2) + "%"
                      : "Unavailable"}
                  </summary>
                  <p>
                    Annualized XIRR of dirty value today against confirmed
                    regular payments and face redemption. Actual days / 365. No
                    defaults, taxes, holidays or optional calls. Leave
                    unconfirmed for irregular cash flows.
                  </p>
                  {bond?.flows.map((f) => (
                    <p key={f.date}>
                      {f.date} · {money(f.value)}
                    </p>
                  ))}
                </details>
              )}
              {v.projected && (
                <p>
                  Projected maturity {money(+v.projected)} · annual rate{" "}
                  {a.rate}% compounded {a.periods} times a year, actual/{a.days}
                </p>
              )}
              <p>
                Net payouts {money(+v.payout)} · Exposure {money(+v.exposure)} ·
                Collateral {money(a.margin || 0)}
              </p>
              <button onClick={() => edit(a)}>Edit terms</button>{" "}
              <button onClick={() => save(null, a.id)}>Reverse asset</button>
            </details>
          );
        })}
    </section>
  );
}
