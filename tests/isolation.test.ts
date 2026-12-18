import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { it, expect } from "vitest";
it("migrates PostgreSQL and blocks cross-owner selection, write and deletion", async () => {
  const db = new PGlite();
  try {
    for (const file of readdirSync("db")
      .filter((n) => n.endsWith(".sql"))
      .sort())
      await db.exec(readFileSync("db/" + file, "utf8"));
    await db.exec(
      `insert into "user"(id,email,name) values ('a','a@example.invalid','A'),('b','b@example.invalid','B');create role runtime;grant select,insert,update,delete on records to runtime;set role runtime;set app.owner='a';insert into records(owner,kind,body) select 'a',k,'{"ticker":"EX"}'::jsonb from unnest(array['trade','note','watch','alert','report']) k;set app.owner='b';`,
    );
    expect((await db.query("select * from records")).rows).toHaveLength(0);
    await expect(
      db.exec("insert into records(owner,kind,body) values('a','note','{}')"),
    ).rejects.toThrow();
    await db.exec(
      "update records set body='{}';delete from records;insert into records(owner,kind,body) values('b','trade','{\"ticker\":\"EX\"}');set app.owner='a'",
    );
    expect(
      (await db.query("select * from records where body->>'ticker'='EX'")).rows,
    ).toHaveLength(5);
  } finally {
    await db.close();
  }
});
