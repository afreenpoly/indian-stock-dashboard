import { pool, auth } from "@/lib/auth";
export const dynamic = "force-dynamic";
export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  if (!auth)
    return Response.json(
      { tracker: "unconfigured", sample: true },
      { status: 503, headers },
    );
  try {
    const r = await pool.query(
      "select current_user as role, not (rolsuper or rolbypassrls) and current_user<>pg_get_userbyid(c.relowner) and c.relrowsecurity and c.relforcerowsecurity as safe from pg_roles join pg_class c on c.oid='records'::regclass where rolname=current_user",
    );
    if (!r.rows[0]?.safe) throw Error();
    await pool.query("select id from session limit 0");
    return Response.json({ tracker: "ready", sample: true }, { headers });
  } catch {
    return Response.json(
      { tracker: "unavailable", sample: true },
      { status: 503, headers },
    );
  }
}
