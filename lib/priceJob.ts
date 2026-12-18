import { createHash } from "node:crypto";
import type { Client } from "pg";
import { series, twelve, type Session } from "./market";
import { approved } from "./approved";
export async function quotes(db: Client) {
  const key = process.env.TWELVE_DATA_KEY,
    limit = Number(process.env.QUOTE_DAILY_LIMIT ?? 0);
  if (
    !key ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    !(await approved(db, "market"))
  )
    return { quotes: "Disabled", errors: 0 };
  const shares =
    await db.query(`select distinct on (i.isin) i.isin,i.issuer,l.exchange,l.symbol
from instruments i join (select distinct issuer from due_issuers) d using(issuer) join listings l using(isin)
where l.meta->>'licensed'='true' and l.meta->>'suspended'='false'
order by i.isin,l.exchange desc`);
  let done = 0,
    errors = 0;
  for (const { isin, issuer, exchange, symbol } of shares.rows) {
    if (!["NSE", "BSE"].includes(exchange)) continue;
    const calendar = (
      await db.query(
        `select session_date::text as date,publication as publish,ends_week as "weekEnds" from exchange_sessions where exchange=$1 and publication<=now() order by session_date desc limit 530`,
        [exchange],
      )
    ).rows
      .reverse()
      .map((s) => ({ ...s, publish: s.publish.toISOString() })) as Session[];
    const last = calendar.at(-1);
    if (!last || calendar.length < 2) continue;
    const job = "price:" + isin,
      lease = crypto.randomUUID();
    const claim = await db.query(
      `insert into jobs(key,lease,until_at,attempt,status) values($1,$2,now()+interval '5 minutes',now(),'running') on conflict(key) do update set lease=excluded.lease,until_at=excluded.until_at,attempt=now(),status='running' where jobs.until_at<now() and (jobs.latest is null or jobs.latest<$3) returning attempt`,
      [job, lease, last.publish],
    );
    if (!claim.rowCount) continue;
    try {
      const budget = await db.query(
        `insert into quote_budget values((now() at time zone 'UTC')::date,1) on conflict(day) do update set used=quote_budget.used+1 where quote_budget.used<$1 returning used`,
        [limit],
      );
      if (!budget.rowCount) throw Error();
      const raw = await twelve(
        key,
        exchange,
        new Set(calendar.map((x) => x.date)),
      ).load(symbol, calendar[0].date);
      const known = claim.rows[0].attempt.toISOString();
      const facts = (
        await db.query(
          "select effective::text,known_at as known,factor from actions where isin=$1 and known_at<=$2",
          [isin, known],
        )
      ).rows.map((x) => ({
        effective: x.effective,
        known: x.known.toISOString(),
        factor: Number(x.factor),
      }));
      const { adjusted, stale } = series(raw, calendar, facts, known);
      if (stale) throw Error();
      await db.query("begin");
      const values = [
        ...raw.filter((x) => x.complete).map((b) => ({ ...b, feed: "raw" })),
        ...adjusted.map((b) => ({ ...b, feed: "adjusted" })),
      ].map((b) => ({
        ...b,
        revision: createHash("sha256").update(JSON.stringify(b)).digest("hex"),
      }));
      await db.query(
        `insert into market_cache(feed,security,session_date,revision,provider,known_at,payload)
 select b->>'feed',$1,(b->>'date')::date,b->>'revision','Twelve Data',$2,b from jsonb_array_elements($3::jsonb) b on conflict do nothing`,
        [isin, known, JSON.stringify(values)],
      );
      const end = adjusted.at(-1)!,
        prior = adjusted.at(-2)!;
      await db.query(
        `insert into marks values($1,$2,$3,$4,'Twelve Data',$5) on conflict(isin,session_date) do update set price=excluded.price,previous=excluded.previous,revision=excluded.revision`,
        [isin, last.date, end.close, prior.close, values.at(-1)!.revision],
      );
      await db.query(
        "insert into due_alerts values($1,$2,$3,$4) on conflict(issuer,session_date) do update set price=excluded.price,previous=excluded.previous",
        [issuer, last.date, end.close, prior.close],
      );
      if (
        !(
          await db.query(
            "update jobs set status='Updated',success=attempt,latest=$3,until_at=now() where key=$1 and lease=$2",
            [job, lease, last.publish],
          )
        ).rowCount
      )
        throw Error();
      await db.query("commit");
      done++;
    } catch {
      await db.query("rollback");
      await db.query(
        "update jobs set status='Delayed',until_at=now() where key=$1 and lease=$2",
        [job, lease],
      );
      errors++;
    }
  }
  return { quotes: done, errors };
}
