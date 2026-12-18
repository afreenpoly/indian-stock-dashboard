import { approved } from "../lib/approved";
import { quotes } from "../lib/priceJob";
import { Client } from "pg";
import { everything, topic } from "../lib/news";
async function run() {
  if (!process.env.JOB_DATABASE_URL) throw Error();
  const db = new Client({ connectionString: process.env.JOB_DATABASE_URL });
  await db.connect();
  try {
    const enabled =
      process.env.NEWS_APPROVED === "true" &&
      (await approved(db, "news")) &&
      process.env.NEWS_API_KEY;
    const quota = Number(process.env.NEWS_DAILY_LIMIT ?? 0);
    const list = await db.query(
      "select d.*,j.success from due_issuers d left join jobs j on j.key='news:'||d.issuer order by j.attempt nulls first limit 100",
    );
    const prices = await quotes(db).catch(() => ({
      quotes: "Unavailable",
      errors: 1,
    }));
    let failed = prices.errors,
      done = 0;
    if (enabled && quota > 0)
      for (const company of list.rows) {
        const key = "news:" + company.issuer,
          lease = crypto.randomUUID();
        const acquired = await db.query(
          `insert into jobs(key,lease,until_at,attempt,status) values($1,$2,now()+interval '5 minutes',now(),'running')
on conflict(key) do update set lease=excluded.lease,until_at=excluded.until_at,attempt=now(),status='running'
where jobs.until_at<now() and (jobs.success is null or jobs.success<date_bin(interval '30 minutes',now(),timestamptz '2000-01-01 00:00Z')) returning attempt`,
          [key, lease],
        );
        if (!acquired.rowCount) continue;
        try {
          const now = acquired.rows[0].attempt;
          const from = new Date(
            Math.max(
              +now - 86400000 * 7,
              company.success ? +company.success - 3600000 : +now - 86400000,
            ),
          );
          const items = await everything(
            enabled,
            [company.name, ...company.aliases],
            from.toISOString(),
            now.toISOString(),
            async () =>
              !!(
                await db.query(
                  `insert into budget values((now() at time zone 'UTC')::date,1) on conflict(day) do update set used=budget.used+1 where budget.used<$1 returning used`,
                  [quota],
                )
              ).rowCount,
          );
          await db.query("begin");
          for (const x of items)
            await db.query(
              `insert into stories(issuer,url,headline,source,published,kind) values($1,$2,$3,$4,$5,$6) on conflict(issuer,url) do update set headline=excluded.headline,published=excluded.published,received=now() where stories.published<=excluded.published`,
              [
                company.issuer,
                x.url,
                x.title,
                x.source.name,
                x.publishedAt,
                topic(x.title),
              ],
            );
          if (
            !(
              await db.query(
                "update jobs set latest=greatest(latest,$1),success=attempt,status=$2,until_at=now() where key=$3 and lease=$4",
                [
                  items[0]?.publishedAt ?? null,
                  items.length ? "Updated" : "No new stories",
                  key,
                  lease,
                ],
              )
            ).rowCount
          )
            throw Error();
          await db.query("commit");
          done++;
        } catch {
          await db.query("rollback");
          await db.query(
            "update jobs set status=$1,until_at=now() where key=$2 and lease=$3",
            ["Couldn’t refresh", key, lease],
          );
          failed++;
        }
      }
    const status = failed
      ? "Delayed"
      : enabled && quota > 0
        ? "Checked"
        : "Disabled";
    await db.query(
      "insert into jobs(key,status,attempt) values('sync',$1,now()) on conflict(key) do update set status=$1,attempt=now()",
      [status],
    );
    console.log({ status, done, failed, prices, considered: list.rowCount });
    if (failed) process.exitCode = 1;
  } finally {
    await db.end();
  }
}
run().catch(() => {
  console.error("Sync failed. Check restricted job connection and migrations.");
  process.exitCode = 1;
});
