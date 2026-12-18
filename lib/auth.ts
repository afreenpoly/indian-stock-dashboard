import { Pool } from "pg";
import { betterAuth } from "better-auth";
import { magicLink } from "better-auth/plugins";
import { createTransport } from "nodemailer";
import { headers } from "next/headers";
import { environment } from "./env";
const env = environment();
export const pool = new Pool({
  connectionString: env?.DATABASE_URL,
  max: 5,
  connectionTimeoutMillis: 5000,
});
pool.on("error", () => console.error("Database unavailable"));
export const google = !!(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
);
export const auth = env
  ? betterAuth({
      database: pool,
      baseURL: env.APP_URL,
      secret: env.AUTH_SECRET,
      logger: { disabled: true },
      trustedOrigins: [env.APP_URL],
      advanced: { useSecureCookies: true },
      rateLimit: { enabled: true, storage: "database" },
      session: { expiresIn: 604800 },
      socialProviders: google
        ? {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID!,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            },
          }
        : {},
      plugins: [
        magicLink({
          storeToken: "hashed",
          expiresIn: 300,
          async sendMagicLink({ email, url }) {
            await createTransport(env.SMTP_URL).sendMail({
              from: env.MAIL_FROM,
              to: email,
              subject: "Your Kosha sign-in link",
              text:
                "Open once within five minutes to sign in. Ignore if unexpected.\n" +
                url,
            });
          },
        }),
      ],
    })
  : null;
export async function identity() {
  const session = await auth?.api.getSession({ headers: await headers() });
  return session?.user.emailVerified ? session : null;
}
