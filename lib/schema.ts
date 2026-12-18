import { pgTable, text, jsonb, uuid, timestamp } from "drizzle-orm/pg-core";
export const records = pgTable("records", {
  id: uuid().defaultRandom().notNull(),
  owner: text().notNull(),
  kind: text().notNull(),
  body: jsonb().$type<Record<string, unknown>>().notNull(),
  batch: uuid(),
  ref: text(),
  created: timestamp({ withTimezone: true }).defaultNow().notNull(),
});
export type Item = Omit<typeof records.$inferSelect, "owner" | "created"> & {
  created: string;
};
