import { z } from "zod";
export const noteSchema = z.object({
  action: z.literal("note"),
  category: z.enum(["watch", "journal", "thesis"]),
  company: z.string().trim().min(1).max(90),
  group: z.string().trim().max(50).default("Main"),
  note: z.string().max(2000),
  threshold: z
    .string()
    .regex(/^\d{0,12}(\.\d{1,4})?$/)
    .default(""),
  muted: z.boolean().default(false),
  archived: z.boolean().default(false),
  review: z.iso.date().or(z.literal("")).default(""),
});
