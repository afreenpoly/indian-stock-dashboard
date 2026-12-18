import { z } from "zod";
const config = z.object({
  APP_URL: z.url().startsWith("https://"),
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//),
  AUTH_SECRET: z.string().min(32),
  SMTP_URL: z.string().regex(/^smtps?:\/\//),
  MAIL_FROM: z.email(),
});
export function environment(
  input: Record<string, string | undefined> = process.env,
) {
  const result = config.safeParse(input);
  return result.success ? result.data : null;
}
