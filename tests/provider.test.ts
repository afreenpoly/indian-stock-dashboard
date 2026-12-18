import { it, expect, vi } from "vitest";
import { Client } from "pg";
import { quotes } from "../lib/priceJob";
import { approved } from "../lib/approved";
it("never calls a provider without independent release gates", async () => {
  const db = new Client();
  vi.stubEnv("KILL_SWITCH", "true");
  vi.stubEnv("MARKET_APPROVED", "true");
  vi.stubEnv("TWELVE_DATA_KEY", "fixture");
  vi.stubEnv("QUOTE_DAILY_LIMIT", "1");
  try {
    expect(await approved(db, "market")).toBe(false);
    expect((await quotes(db)).quotes).toBe("Disabled");
  } finally {
    vi.unstubAllEnvs();
  }
});
it.skipIf(process.env.CI_POSTGRES !== "isolated")(
  "stores permitted EOD revisions once, adjusts the split and respects revocation",
  async () => {
    const db = new Client({
      host: "127.0.0.1",
      port: 55439,
      database: "kosha_test",
      user: "postgres",
    });
    await db.connect();
    const response = vi.fn(async () =>
      Response.json({
        meta: { symbol: "EX", exchange: "NSE", currency: "INR" },
        values: ["2025-01-02", "2025-01-03"].map((datetime, i) => {
          const price = i ? "50" : "100";
          return {
            datetime,
            open: price,
            close: price,
            high: price,
            low: price,
            volume: "100",
          };
        }),
      }),
    );
    vi.stubGlobal("fetch", response);
    vi.stubEnv("MARKET_APPROVED", "true");
    vi.stubEnv("KILL_SWITCH", "false");
    vi.stubEnv("TWELVE_DATA_KEY", "fixture");
    vi.stubEnv("QUOTE_DAILY_LIMIT", "1");
    try {
      await db.query(`insert into "user"(id,email,name) values ('feed','feed@example.invalid','Sample');
insert into approvals values('market','test',current_date-1,current_date+1,'synthetic',true);
insert into instruments(isin,issuer,name) values('TEST','EX','Example Industries');
insert into listings values('NSE','EX','TEST','{"licensed":true,"suspended":false}');
insert into interests values('feed','EX',null);
insert into exchange_sessions values('NSE','2025-01-02','2025-01-02 11:00Z',false),('NSE','2025-01-03','2025-01-03 11:00Z',true);
insert into actions values('TEST','2025-01-03','2025-01-01 00:00Z',2,'test')`);
      expect(await quotes(db)).toEqual({ quotes: 1, errors: 0 });
      expect((await quotes(db)).quotes).toBe(0);
      expect(response).toHaveBeenCalledTimes(1);
      expect(
        (
          await db.query(
            "select price::int,previous::int from marks where isin='TEST'",
          )
        ).rows,
      ).toEqual([{ price: 50, previous: 50 }]);
      expect(
        (await db.query("select * from market_cache where security='TEST'"))
          .rows,
      ).toHaveLength(4);
      await db.query(
        "update approvals set approved=false where scope='market'",
      );
      expect((await quotes(db)).quotes).toBe("Disabled");
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
      await db.end();
    }
  },
);
