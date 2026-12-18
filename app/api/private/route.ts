import { noteSchema } from "@/lib/notes";
import { assetChange, assetRows } from "@/lib/assets";
import { change, update } from "@/lib/transactions";
import { identity } from "@/lib/auth";
import { privateData } from "@/lib/storage";
import { sql } from "drizzle-orm";
import { records } from "@/lib/schema";
import { z } from "zod";
const response = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function GET() {
  try {
    const s = await identity();
    if (!s) return response(null, 401);
    const r = response({
      email: s.user.email,
      records: await privateData(s.user.id, async (_, rows) => rows),
    });
    r.headers.set("Content-Disposition", 'attachment; filename="kosha.json"');
    return r;
  } catch {
    return response(null, 503);
  }
}
const schema = z.discriminatedUnion("action", [
  noteSchema,
  assetChange,
  change,
  z.object({ action: z.literal("erase"), confirm: z.literal("DELETE") }),
  z.object({
    action: z.literal("settings"),
    name: z.string().trim().min(1).max(60),
  }),
]);
export async function POST(req: Request) {
  if (
    req.headers.get("origin") !== process.env.APP_URL ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return response(null, 403);
  try {
    const s = await identity();
    if (!s) return response(null, 401);
    const raw = await req.text();
    if (raw.length > 500000) return response(null, 413);
    const parsed = schema.safeParse(JSON.parse(raw));
    if (!parsed.success) return response(null, 422);
    const owner = s.user.id,
      input = parsed.data;
    await privateData(owner, async (tx, data) => {
      if (input.action === "note") {
        if (input.category === "watch") {
          if (input.archived)
            await tx.execute(
              sql`delete from interests where owner=${owner} and issuer=${input.company}`,
            );
          else
            await tx.execute(
              sql`insert into interests(owner,issuer) select ${owner},issuer from instruments where issuer=${input.company} on conflict do nothing`,
            );
        }
        await tx
          .insert(records)
          .values({
            owner,
            kind: input.category,
            body: input,
            ref: input.category === "watch" ? input.company : null,
          })
          .onConflictDoUpdate({
            target: [records.owner, records.kind, records.ref],
            set: { body: input, created: new Date() },
          });
        return;
      }
      if (input.action === "change" || input.action === "asset") {
        const items =
          input.action === "change"
            ? update(data, input)
            : assetRows(data, input);
        if (!items.length) throw Error();
        for (const item of items)
          if ("isin" in item.body && item.body.isin)
            await tx.execute(
              sql`insert into interests(owner,issuer) select ${owner},issuer from instruments where isin=${item.body.isin} on conflict do nothing`,
            );
        await tx.insert(records).values(
          items.map(({ id, kind, body, batch, ref }) => ({
            id,
            kind,
            body,
            batch,
            ref,
            owner,
          })),
        );
        return;
      }
      if (input.action === "erase") {
        if (Date.now() - s.session.createdAt.getTime() > 600000) throw Error();
        await tx.execute(sql`delete from "user" where id=${owner}`);
        return;
      }
      await tx
        .insert(records)
        .values({
          owner,
          kind: "settings",
          body: { name: input.name },
          ref: "preferences",
        })
        .onConflictDoUpdate({
          target: [records.owner, records.kind, records.ref],
          set: { body: { name: input.name } },
        });
    });
    return response({ ok: true });
  } catch {
    return response(null, 400);
  }
}
