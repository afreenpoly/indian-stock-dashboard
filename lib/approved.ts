import type { Pool, Client } from "pg";
import { allowed, type Scope } from "./policy";
export async function approved(db: Client | Pool, scope: Scope) {
  if (
    process.env.KILL_SWITCH !== "false" ||
    process.env[scope.toUpperCase() + "_APPROVED"] !== "true"
  )
    return false;
  try {
    const r = await db.query(
      "select scope,operator,evidence,reviewed::text,expires::text,approved from approvals where scope=$1",
      [scope],
    );
    return allowed(scope, r.rows, new Date().toISOString().slice(0, 10), false);
  } catch {
    return false;
  }
}
