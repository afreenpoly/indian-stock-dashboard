# Operator handoff

## Release state

Local and CI checks are separate from production approval. No paid resources are authorized. Do not apply the root Blueprint under this budget. It specifies the future paid cron service. The approved web-only alternative is [render-free.yaml](render-free.yaml), with automatic deployments off. No external feeds are required for the sample or private tracking. Do not publish the sample as research.

## Windows setup

1. Use Node 24 LTS and npm. Run `npm.cmd ci`, then `npm.cmd run dev` in PowerShell. Visit http://localhost:3000/demo. All holdings there are fictional and temporary. The dashboard intentionally works without sign-in configuration in this route only.
2. For private use, create a Neon development branch from a verified project with no production customer data. Keep migration, restricted web and job roles separate. Use direct TLS for migration and a pooled TLS connection for the web app. See [Neon connections](https://neon.com/docs/connect/connect-from-any-app). Never connect a production URL to tests.
3. Populate only the needed names from .env.example in the deployment secret manager. Use a separate, ignored .env.local in local development. Use canonical HTTPS origin without a trailing slash. Local testing of secure sign-in needs HTTPS. Google redirect is APP_URL followed by /api/auth/callback/google. Confirm SMTP sender ownership and TLS transport. Configure request limits and trusted proxy IP handling at the edge. Never log magic-link URLs or query strings.
4. Run `npm.cmd run check` for formatting, lint, type checking, tests, build and browser tests. Windows uses Chrome. Linux needs `npx playwright install --with-deps chromium`. The isolated PostgreSQL job in CI runs migrations twice and uses synthetic emails with a mock mail transport. Local PGlite tests run without credentials. Never set CI_POSTGRES manually against a shared database.
5. Run `npm.cmd run replay` then `npm.cmd run format`. Compare docs/replay.json with the committed artifact. It is a test record with fictional bars, no validated trading performance.

## Migrate and restore

- Record the previous application SHA, migration digests, grant set, release time and operator. Confirm the provider restore window. Take a pre-release restore point or branch within plan limits and test a restore into a separate isolated branch. If this requires payment, stop until separately approved.
- Set MIGRATION_URL only in the one-time migration runner for the intended branch. Use `npm.cmd run migrate`. For local PowerShell with an ignored environment file use `node --env-file=.env.local --import tsx scripts/migrate.ts`. The runner uses a transaction-scoped advisory lock and immutable SHA-256 history. No destructive resets. Check every db/*.sql digest and migration row before proceeding. Apply additive changes first. Never give the migration URL to the application.
- Create separate non-owner login roles with no superuser or BYPASSRLS attribute via the database administrator. Grant the web role schema USAGE, SELECT/INSERT/UPDATE/DELETE on the five auth tables, SELECT/INSERT/UPDATE on records, SELECT/INSERT/DELETE on interests and SELECT on instruments. Restrict access to identity tables to the trusted authentication process. Do not expose SQL access to users. Grant the scheduler schema USAGE, SELECT on due_issuers, and SELECT/INSERT/UPDATE on jobs, stories and budget. Create the view under its trusted owner. Do not grant access to raw customer records or portfolios to the scheduler.
- Rehearse two synthetic accounts, export and permanent deletion, cross-account ID rejection and a sign-in after a web restart. Verify the same records persist. Test HTTP-only, secure cookie flags, expired links, logout and email throttling. Check grants with the runtime role. Remove test users.
- For rollback, stop new writes and sync, disable all feeds, redeploy the previous compatible SHA with auto-deploy off. Keep compatible additive schema. For a data incident restore the pre-release point to a separate branch, compare customer count, FIFO, balances, deletion audit and new entries. Replay verified post-backup changes, including deletions. Obtain approval before switching pooled connections. Never replace a live branch in place. Test readiness, session revocation and isolation before restoring traffic.
- Active account deletion cascades through records and sessions. Verification and rate-limit entries need expiration housekeeping. Define retention, backup expiry, deletion replay and incident owners before collecting personal information. No customer material in Git, fixtures, external providers or screenshots.

## Render

The full [Blueprint](../render.yaml) and web-only file follow the [Render specification](https://render.com/docs/blueprint-spec). Both were checked with the [official JSON schema](https://render.com/schema/render.yaml.json). Local schema validation does not check account permissions or quotas. Revalidate before use with `render blueprints validate docs/render-free.yaml`.

1. Require green CI, an approved SHA on main and a protected promotion process. For free hosting select only docs/render-free.yaml. Do not provision the root Blueprint. Supply web secrets from the secret manager, never via the repository. Disable Blueprint auto-sync and auto-deploy. Set the final HTTPS origin before sending login links.
2. Check /api/health for the deployed Git SHA. /api/ready must return HTTP 200 for private tracking. HTTP 503 means authentication or storage needs configuration. Test the previous section and confirm sample mode contains no customer data. Check keyboard focus, search, freshness, mobile layout and an offline retry.
3. The [scheduled job](https://render.com/docs/cronjobs) requires a separate budget approval. If approved later, configure JOB_DATABASE_URL for the job alone. Default KILL_SWITCH to true and NEWS_APPROVED to false. Apply provider limits only after written review. With an authorized test plan run `npm.cmd run sync` once, inspect jobs.attempt, success, latest and status. Then independently check the next UTC half hour. A disabled job is not a verified fetch. Alert on non-zero exit, missed windows, stale success and repeated quota errors.

## Estimated operating costs

Checked 18 December 2026. Reconfirm plans and taxes before release. Zero paid resources were activated.

| Component                                                                   | Budget and limits                                                                                                                                                       |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Render web](https://render.com/pricing)                                    | Free tier $0 subject to sleep and usage limits. No always-on guarantee.                                                                                                 |
| [Render Cron](https://render.com/docs/cronjobs)                             | At least US$1 per service per month, billed for active time. Off.                                                                                                       |
| [Neon](https://neon.com/pricing)                                            | $0 only within account free quotas. Verify storage, compute, restore window and branch allowance.                                                                       |
| [Better Auth](https://www.better-auth.com/docs/plugins/magic-link) and mail | Library runs in the app. SMTP delivery and domain costs depend on the selected provider. No purchase.                                                                   |
| [Twelve Data](https://twelvedata.com/exchanges?country=India)               | No enabled feed. Verify exchange, symbol, business plan and redistribution pricing in writing.                                                                          |
| [NewsAPI](https://newsapi.org/pricing)                                      | Developer is for development only, 100 requests per day at review. 48 windows × 100 companies = 4,800 before pagination. Production licensing requires separate review. |

## Additional grants for an approved feed

Use only after verifying the named products. Neither runtime role may modify approvals. The web role needs SELECT on approvals, listings, marks, jobs, exchange_sessions, due_alerts and stories plus SELECT/INSERT on notifications subject to RLS. The job role needs SELECT on approvals, instruments, listings, actions and exchange_sessions, SELECT/INSERT/UPDATE on quote_budget, due_alerts and marks plus INSERT/SELECT on market_cache. Seed licensed instruments, actions and calendars through the migration operator. The worker reads no user holdings. Configure MARKET_APPROVED and NEWS_APPROVED separately, with matching evidence and expiry. Keep provider keys only on the worker. Calendar coverage and freshness must be monitored independently. Confirm quota limits with the provider before setting QUOTE_DAILY_LIMIT or NEWS_DAILY_LIMIT.
