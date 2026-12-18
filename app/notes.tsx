"use client";
import { useState } from "react";
import type { Item } from "@/lib/schema";
import { send } from "./access";
import { noteSchema } from "@/lib/notes";
import { ist } from "@/lib/format";
export function Notes({
  data,
  demo,
  company = "",
  category = "watch",
}: {
  data: Item[];
  demo: boolean;
  company?: string;
  category?: "watch" | "journal" | "thesis";
}) {
  const [rows, change] = useState(
      data.filter(
        (x) => x.kind === category && (!company || x.body.company === company),
      ),
    ),
    [message, show] = useState("");
  async function save(input: unknown) {
    try {
      const value = noteSchema.parse(input);
      if (demo) {
        change((prev) => [
          {
            body: value,
            created: new Date().toISOString(),
            id: crypto.randomUUID(),
            kind: category,
            ref: null,
            batch: null,
          },
          ...prev.filter(
            (x) => category !== "watch" || x.body.company !== value.company,
          ),
        ]);
        show("Saved for this view.");
        return;
      }
      await send("private", value);
      location.reload();
    } catch {
      show("Check the company, note and threshold and retry.");
    }
  }
  const watch = category === "watch";
  return (
    <section>
      <h2>
        {watch
          ? "Watchlist"
          : category === "journal"
            ? "Decision journal"
            : "Investment thesis"}
      </h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save({
            action: "note",
            category,
            ...Object.fromEntries(new FormData(e.currentTarget)),
          });
        }}
      >
        <div className="row">
          <label>
            Company
            <input
              name="company"
              defaultValue={company}
              readOnly={!!company}
              required
            />
          </label>
          {watch ? (
            <>
              <label>
                Group
                <input name="group" defaultValue="Main" />
              </label>
              <label>
                My price threshold ₹<input name="threshold" />
              </label>
            </>
          ) : (
            <label>
              Next review
              <input type="date" name="review" />
            </label>
          )}
        </div>
        <label>
          {watch
            ? "Research note"
            : category === "journal"
              ? "Evidence, counterargument, plan and later outcome"
              : "Business, milestones, valuation limits and evidence against ownership"}
          <textarea name="note" required={!watch} />
        </label>
        <div className="row">
          <button className="primary">
            {watch ? "☆ Save to watchlist" : "Save dated note"}
          </button>
        </div>
      </form>
      <p role="status">{message}</p>
      {watch && (
        <small>
          Price alerts require licensed marks. Thresholds are stored privately.
        </small>
      )}
      {rows
        .filter((r) => !r.body.archived)
        .map((r) => {
          const v = noteSchema.parse(r.body);
          return (
            <div key={r.id}>
              <h3>
                {v.group} · {v.company}
              </h3>
              <p>
                {v.note} {v.threshold && "₹" + v.threshold}
              </p>
              <small>
                {ist(r.created)} {v.review && " · Review " + v.review}
              </small>
              {watch && (
                <div className="row">
                  <button onClick={() => save({ ...v, muted: !v.muted })}>
                    {v.muted ? "Unmute" : "Mute"}
                  </button>
                  <button onClick={() => save({ ...v, archived: true })}>
                    Remove
                  </button>
                </div>
              )}
            </div>
          );
        })}
    </section>
  );
}
