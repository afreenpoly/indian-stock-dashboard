import { Client } from "pg";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
async function migrate() {
  if (!process.env.MIGRATION_URL) throw Error();
  const db = new Client({ connectionString: process.env.MIGRATION_URL });
  await db.connect();
  try {
    await db.query("begin");
    await db.query("select pg_advisory_xact_lock(87328423)");
    await db.query(
      "create table if not exists migrations(name text primary key,digest text not null)",
    );
    for (const name of readdirSync("db")
      .filter((n) => n.endsWith(".sql"))
      .sort()) {
      const sql = readFileSync("db/" + name, "utf8").replaceAll("\r\n", "\n");
      const digest = createHash("sha256").update(sql).digest("hex");
      const old = await db.query(
        "select digest from migrations where name=$1",
        [name],
      );
      if (old.rowCount) {
        if (old.rows[0].digest !== digest) throw Error();
        continue;
      }
      await db.query(sql);
      await db.query("insert into migrations values($1,$2)", [name, digest]);
      console.log("Applied", name);
    }
    await db.query("commit");
  } finally {
    await db.end();
  }
}
migrate().catch(() => {
  console.error(
    "Migration failed. Check direct connection, schema and migration history.",
  );
  process.exitCode = 1;
});
