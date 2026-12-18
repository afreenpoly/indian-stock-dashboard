import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { it, expect } from "vitest";
it("rolls back an incompatible migration and restores an isolated snapshot", async () => {
  const db = new PGlite();
  for (const f of readdirSync("db")
    .filter((n) => n.endsWith(".sql"))
    .sort())
    await db.exec(readFileSync("db/" + f, "utf8"));
  await db.exec(
    `insert into "user"(id,email,name) values('fixture','test@example.invalid','Synthetic'); insert into records(owner,kind,body) values ('fixture','trade','{"units":"5"}')`,
  );
  await db.exec("begin;alter table records add column trial text");
  await expect(
    db.exec("alter table records add column trial text"),
  ).rejects.toThrow();
  await db.exec("rollback");
  expect(
    (
      await db.query(
        "select column_name from information_schema.columns where table_name='records' and column_name='trial'",
      )
    ).rows,
  ).toHaveLength(0);
  const snapshot = await db.dumpDataDir();
  await db.close();
  const restored = await PGlite.create({ loadDataDir: snapshot });
  try {
    expect(
      (
        await restored.query(
          "select body->>'units' as units from records where owner='fixture'",
        )
      ).rows,
    ).toEqual([{ units: "5" }]);
  } finally {
    await restored.close();
  }
}, 60000);
