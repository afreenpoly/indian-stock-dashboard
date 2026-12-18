export const dynamic = "force-dynamic";
export function GET() {
  return Response.json(
    { ok: true, revision: process.env.RENDER_GIT_COMMIT ?? "local" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
