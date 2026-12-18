import { approved } from "@/lib/approved";
import { pool } from "@/lib/auth";
import { privateData } from "@/lib/storage";
import { sql } from "drizzle-orm";
import { money } from "@/lib/format";
export async function Alerts({ owner }: { owner: string }) {
  if (!(await approved(pool, "market"))) return null;
  const rows = await privateData(owner, async (tx) => {
    await tx.execute(sql`insert into notifications(owner,rule,event,details)
select r.owner,r.id,a.session_date::text,jsonb_build_object('issuer',a.issuer,'price',a.price::text,'threshold',r.body->>'threshold') from records r join due_alerts a on a.issuer=r.body->>'company'
where r.owner=${owner} and r.kind='watch' and r.body->>'muted'='false' and r.body->>'archived'='false'
and a.session_date>(r.created at time zone 'Asia/Kolkata')::date and
((a.previous<nullif(r.body->>'threshold','')::numeric and a.price>=nullif(r.body->>'threshold','')::numeric)
or (a.previous>nullif(r.body->>'threshold','')::numeric and a.price<=nullif(r.body->>'threshold','')::numeric))
on conflict do nothing`);
    return (
      await tx.execute(
        sql`select n.event,n.details from notifications n join records r on (r.owner,r.id)=(n.owner,n.rule) where n.owner=${owner} and r.body->>'muted'='false' and r.body->>'archived'='false' order by n.event desc limit 20`,
      )
    ).rows as {
      event: string;
      details: { issuer: string; price: string; threshold: string };
    }[];
  });
  return (
    <section>
      <h2>Recent crossings</h2>
      {!rows.length && <p>No recorded crossings.</p>}
      {rows.map((r) => (
        <p key={r.event + r.details.issuer}>
          {r.event} · {r.details.issuer} closed at {money(r.details.price)}{" "}
          across your {money(r.details.threshold)} threshold.
        </p>
      ))}
    </section>
  );
}
