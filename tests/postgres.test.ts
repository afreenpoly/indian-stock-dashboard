import { it, expect, vi } from "vitest";
import { Client } from "pg";
import { randomBytes } from "node:crypto";
const state = vi.hoisted(() => ({ cookie: "", url: "" }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ cookie: state.cookie }),
}));
vi.mock("nodemailer", () => ({
  createTransport: () => ({
    sendMail: async ({ text }: { text: string }) => {
      state.url = text.split("\n").at(-1)!;
    },
  }),
}));
it.skipIf(process.env.CI_POSTGRES !== "isolated")(
  "uses real PostgreSQL for one-time email, ownership, restore and revocation",
  async () => {
    const base = "https://example.invalid",
      db = new Client({
        host: "127.0.0.1",
        port: 55439,
        database: "kosha_test",
        user: "postgres",
      });
    await db.connect();
    await db.query("create role kosha_runtime login");
    await db.query(
      'grant usage on schema public to kosha_runtime;grant select,insert,update,delete on "user",verification,session,account,"rateLimit",records,interests to kosha_runtime;grant select on instruments to kosha_runtime',
    );
    await db.end();
    vi.stubEnv(
      "DATABASE_URL",
      "postgresql://kosha_runtime@127.0.0.1:55439/kosha_test",
    );
    vi.stubEnv("AUTH_SECRET", randomBytes(40).toString("hex"));
    vi.stubEnv("APP_URL", base);
    vi.stubEnv("SMTP_URL", "smtps://example.invalid");
    vi.stubEnv("MAIL_FROM", "test@example.invalid");
    const { auth, pool } = await import("../lib/auth");
    const { GET, POST } = await import("../app/api/private/route");
    const post = (data: unknown) =>
      POST(
        new Request(base + "/api/private", {
          method: "POST",
          headers: { origin: base, "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }),
      );
    async function login(email: string) {
      const res = await auth!.handler(
        new Request(base + "/api/auth/sign-in/magic-link", {
          method: "POST",
          headers: {
            origin: base,
            "Content-Type": "application/json",
            "x-forwarded-for": "127.0.0.1",
          },
          body: JSON.stringify({ email, callbackURL: "/portfolio" }),
        }),
      );
      expect(res.status).toBe(200);
      const logged = await auth!.handler(new Request(state.url));
      const cookies = logged.headers
        .getSetCookie()
        .map((v) => v.split(";")[0])
        .join("; ");
      expect(Boolean(cookies)).toBe(true);
      const repeated = await auth!.handler(new Request(state.url));
      expect(
        repeated.headers
          .getSetCookie()
          .some((x) => x.includes("session_token=")),
      ).toBe(false);
      return cookies;
    }
    try {
      const a = await login("first@example.invalid");
      state.cookie = a;
      expect(
        (
          await post({
            action: "change",
            entries: [
              {
                date: "2025-01-01",
                action: "Purchase",
                type: "Equity",
                account: "A",
                asset: "Sample",
                units: "12",
                price: "70",
              },
            ],
            reverse: [],
          })
        ).status,
      ).toBe(200);
      const id = (await (await GET()).json()).records[0].id;
      const b = await login("second@example.invalid");
      state.cookie = b;
      expect((await (await GET()).json()).records).toHaveLength(0);
      expect(
        (await post({ action: "change", entries: [], reverse: [id] })).ok,
      ).toBe(false);
      state.cookie = a;
      expect((await (await GET()).json()).records[0].id).toBe(id);
      expect((await post({ action: "erase", confirm: "DELETE" })).ok).toBe(
        true,
      );
      expect((await GET()).status).toBe(401);
      state.cookie = b;
      expect((await GET()).status).toBe(200);
    } finally {
      await pool.end();
      vi.unstubAllEnvs();
    }
  },
  45000,
);
