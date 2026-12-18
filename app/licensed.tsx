import Link from "next/link";
import { pool } from "@/lib/auth";
import { approved } from "@/lib/approved";
import { SearchResults } from "./search";
import { Notes } from "./notes";
import { money, ist } from "@/lib/format";
import { canonical } from "@/lib/news";
import type { Item } from "@/lib/schema";
export async function Licensed({
  q,
  id,
  data,
}: {
  q: string;
  id?: string;
  data: Item[];
}) {
  if (!(await approved(pool, "market")))
    return <SearchResults demo={false} q={q} />;
  const results = await pool.query(
    `select i.name,i.isin,i.issuer,l.exchange,l.symbol from instruments i join listings l using(isin)
where l.meta->>'licensed'='true' and ($2::text is null or i.isin=$2)
and position(lower($1) in lower(concat_ws(' ',i.name,i.isin,l.exchange,l.symbol,array_to_string(i.aliases,' '))))>0
order by i.name,l.exchange limit 50`,
    [q.slice(0, 100), id ?? null],
  );
  const co = results.rows[0];
  if (!co) return <section>No matching approved listings.</section>;
  if (!id)
    return (
      <section>
        <h2>Approved listings</h2>
        {results.rows.map((r) => (
          <p key={r.exchange + r.symbol}>
            <Link href={"/research/" + encodeURIComponent(r.isin)}>
              {r.name}
            </Link>
            {r.exchange} · {r.symbol} · {r.isin}
          </p>
        ))}
      </section>
    );
  const mark = (
    await pool.query(
      `select m.price,m.previous,m.provider,m.session_date::text as day,j.success,j.status,j.latest from marks m left join jobs j on j.key='price:'||m.isin where m.isin=$1 order by session_date desc limit 1`,
      [id],
    )
  ).rows[0];
  const last = (
    await pool.query(
      "select max(publication) as due,max(session_date)::text as coverage from exchange_sessions where exchange=$1 and publication<=now()",
      [co.exchange],
    )
  ).rows[0];
  const delayed =
    !mark || !last.due || mark.latest < last.due || mark.status !== "Updated";
  const news = await approved(pool, "news");
  const stories = news
    ? (
        await pool.query(
          "select headline,source,published,kind,url from stories where issuer=$1 order by published desc limit 50",
          [co.issuer],
        )
      ).rows
    : [];
  const job = news
    ? (
        await pool.query("select success,status from jobs where key=$1", [
          "news:" + co.issuer,
        ])
      ).rows[0]
    : null;
  const links = stories.flatMap((s) => {
    try {
      return [
        <p key={s.url}>
          <a href={canonical(s.url)} rel="noopener noreferrer">
            {s.headline}
          </a>
          {s.source} · {s.kind} · {ist(s.published)}
        </p>,
      ];
    } catch {
      return [];
    }
  });
  return (
    <>
      <section>
        <h2>{co.name}</h2>
        <small>
          {co.isin} ·{" "}
          {results.rows.map((r) => r.exchange + " " + r.symbol).join(" / ")}
        </small>
        {mark ? (
          <>
            <strong className="total">{money(mark.price)}</strong>
            <p>
              Close change {money(mark.price - mark.previous)} · {mark.day} ·
              EOD · {mark.provider}
            </p>
          </>
        ) : (
          <p>Unpriced</p>
        )}
        <p>
          {delayed ? "Delayed or unverified" : "Matches supplied calendar"} ·
          Calendar through {last.coverage ?? "unknown"}
        </p>
      </section>
      {news && (
        <section>
          <h2>News</h2>
          <p>
            {job?.status ?? "Not checked"} ·{" "}
            {job?.success ? ist(job.success) : "Awaiting first sync"}
          </p>
          {links.slice(0, 5)}
          {links.length > 5 && (
            <details>
              <summary>View all</summary>
              {links.slice(5)}
            </details>
          )}
        </section>
      )}
      <Notes data={data} company={co.issuer} demo={false} />
    </>
  );
}
