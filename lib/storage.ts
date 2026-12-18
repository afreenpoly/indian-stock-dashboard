import { drizzle } from "drizzle-orm/node-postgres";
import { eq, sql, asc } from "drizzle-orm";
import { pool } from "./auth";
import { records, type Item } from "./schema";
const db = drizzle(pool);
export async function privateData<T>(
  owner: string,
  fn: (
    tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
    data: Item[],
  ) => Promise<T>,
) {
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select set_config('app.owner',${owner},true), pg_advisory_xact_lock(hashtextextended(${owner},0))`,
    );
    const rows = await tx
      .select()
      .from(records)
      .where(eq(records.owner, owner))
      .orderBy(asc(records.created), asc(records.id));
    return fn(
      tx,
      rows.map(({ id, body, kind, batch, ref, created }) => ({
        id,
        body,
        kind,
        batch,
        ref,
        created: created.toISOString(),
      })),
    );
  });
}
