# Delivery log

Each checkpoint is identified by its module number in Git. Run `git log --oneline` and compare to origin/main. Source PDFs, prompt and environment stay outside Git. No production promotion from feature work.

## 01 · Foundation

Initialized private repo, shell, fictional route, CI, environment validation and test harness. No customer data or production configuration. Next is authentication and isolation.

Clean npm ci and production npm audit passed after the SMTP patch. Checkpoint requires formatting, lint, type check, unit tests, build and desktop plus 360 px browser tests. Branch rules API returned 403. Use ordinary pushes only.

## 02 · Identity and private storage

Better Auth single-use links and optional Google, same-origin mutations, export, session revocation, deletion and RLS. Tests exercise two owners using a restricted role and anonymous rejection. Neon, HTTPS login and email delivery remain unverified. Next is market identity and calendars.

Checkpoint gate: formatting, ESLint, strict types, Vitest, production build and Playwright. Database tests use isolated PGlite from 02. See Git history for revision.

## 03 · Add listing search, price validation and split-aware sessions

Dual listing, calendar publication, completed weekly series, corporate action adjustment, raw feed adapter and shared schema. Fixtures only. No API key or licensed exchange calendar. Other feed contracts need provider implementations. Next is the ledger.

Checkpoint gate: formatting, ESLint, strict types, Vitest, production build and Playwright. Database tests use isolated PGlite from 02. See Git history for revision.

## 04 · Reconcile FIFO trades, cash transfers and reversible CSV batches

Append-only entries, lot history, cash and manual marks with CSV mapping, preview, reference deduplication and undo. Tests cover FIFO, splits and paired transfers. Fund switches use a sale and purchase. Same-day edits require attention to event order. Next is the extended registry.

Checkpoint gate: formatting, ESLint, strict types, Vitest, production build and Playwright. Database tests use isolated PGlite from 02. See Git history for revision.

## 05 · Value deposits, metals, debt, statements and other assets

Extended manual registry with dated values, reversal and replacement. Tests cover maturity, purity, accrued interest, unpriced and collateral. RD instalments are separate deposits. Automated coupon schedules, YTM, contract resets and scheme rules remain outside this checkpoint. Next is analytics.

Checkpoint gate: formatting, ESLint, strict types, Vitest, production build and Playwright. Database tests use isolated PGlite from 02. See Git history for revision.

## 06 · Connect overview charts, allocation and returns to the ledger

Snapshot and allocation reconciliation, shock, goals, annual return solvers, risk functions and FIFO disposal download. Historical dated marks have partial coverage. Aligned benchmark feed, persistent goals, constituent overlap and customer risk panels remain pending. Next is charting and watchlists.

Checkpoint gate: formatting, ESLint, strict types, Vitest, production build and Playwright. Database tests use isolated PGlite from 02. See Git history for revision.

## 07 · Add company charts, studies, candle context and private watchlists

Fictional OHLCV with linked panes and accessible candle list, daily and completed weekly data, studies, contextual candles and confirmed pivots. Tests cover seeding and context. Full pattern matrix, role reversals, flags, chart preferences and watchlist change history still need work. Next is shared news.

Checkpoint gate: formatting, ESLint, strict types, Vitest, production build and Playwright. Database tests use isolated PGlite from 02. See Git history for revision.

## 08 · Add bounded NewsAPI sync, lease tracking and filing panels

Shared job, canonicalization, quota, dedupe, recovery and synthetic panels. Threshold crossing helper and unique notifications schema only. Delivery, exchange filings adapter, recent-view cache, licensed display and other due work remain pending. No credentials or live sync tests. Next is financial analysis.

Checkpoint gate: formatting, ESLint, strict types, Vitest, production build and Playwright. Database tests use isolated PGlite from 02. See Git history for revision.

## 09 · Link fictional reports, valuation sensitivity and thesis history

Five annual and eight quarterly reports, publication cutoffs, ratio comparisons, FCFF schedules and editable scenarios. No licensed statements, lender model, historical price multiples or FCFE. Next is simulator permissions and sizing.

Checkpoint gate: formatting, ESLint, strict types, Vitest, production build and Playwright. Database tests use isolated PGlite from 02. See Git history for revision.

## 10 · Separate fictional decision cases and private journals

Server-only fictional cases, state precedence, four strategy functions, sizing, journal and permissions fixtures. No approved research or advice route. Manual case inputs, no real suitability engine, execution service or signed publications. Next is replay.

Checkpoint gate: formatting, ESLint, strict types, Vitest, production build and Playwright. Database tests use isolated PGlite from 02. See Git history for revision.

## 11 · Replay four swing rules and monthly momentum without future fills

Synthetic point-in-time fixture, bounded disjoint windows, ambiguity, gap and leakage checks. See docs/replay.json. No empirical market evidence, real universe, calibrated probabilities, investable benchmark or real levy schedule. Next is release review.

Checkpoint gate: formatting, ESLint, strict types, Vitest, production build and Playwright. Database tests use isolated PGlite from 02. See Git history for revision.

## 12 · Verify the responsive app and prepare a no-spend handoff

Added responsive screenshots and tests, readiness, real PostgreSQL CI service, isolated restore drill, fee validation, filtered assets, coverage matrix, release checklist and Render files. Both Blueprints passed official schema validation locally. The first GitHub Actions run had a formatting failure. Later checks supersede that revision. Review final CI before promotion. No live Render service or scheduled run. No Neon project was accessible. No paid services approved. See docs/COVERAGE.md for the open functional work. Next is private sign-in, restore and isolation against an authorized Neon development branch and SMTP sandbox, then verification of the free web configuration. Never apply the paid cron Blueprint under the current budget.

Checkpoint gate: formatting, ESLint, strict types, Vitest, production build and Playwright. Database tests use isolated PGlite from 02. See Git history for revision.

## Checkpoint verification

All twelve module commits below were pushed to private origin/main. Each SHA was compared with the remote at the time of its push. Module 01 passed locally but failed remote formatting. Runs 02 through 12 succeeded on GitHub. Module 12 also passed isolated PostgreSQL 17 sign-in, ownership, revocation and idempotent migration tests. Local backup recovery used PGlite. The synthetic replay had zero filled trades across 32 runs. No reliable estimate.

- [Module 01 - Bootstrap responsive app, CI and browser tests](https://github.com/afreenpoly/indian-stock-dashboard/commit/b9e2baecfe04bbb275c81aae92dcd654b5adb61a)
- [Module 02 - Protect customer records with session ownership and PostgreSQL RLS](https://github.com/afreenpoly/indian-stock-dashboard/commit/decf5c2cded67fb2d5c8f1c8d7c18c529f028f73)
- [Module 03 - Add listing search, price validation and split-aware sessions](https://github.com/afreenpoly/indian-stock-dashboard/commit/235dbab92ea7390f1a2fc4023b65bf1fc679cdd8)
- [Module 04 - Reconcile FIFO trades, cash transfers and reversible CSV batches](https://github.com/afreenpoly/indian-stock-dashboard/commit/28b29ff273dc48494079e8ca70c9f3467eadd405)
- [Module 05 - Value deposits, metals, debt, statements and other assets](https://github.com/afreenpoly/indian-stock-dashboard/commit/46cd1a963ebbb519cbe1294544cfede7a961371d)
- [Module 06 - Connect overview charts, allocation and returns to the ledger](https://github.com/afreenpoly/indian-stock-dashboard/commit/03baf2c6bc875979e699d4d96bfc72cd51e1ea74)
- [Module 07 - Add company charts, studies, candle context and private watchlists](https://github.com/afreenpoly/indian-stock-dashboard/commit/6a2ba3e92e2347171c4e9b0ebbbb623a1d4ce0eb)
- [Module 08 - Add bounded NewsAPI sync, lease tracking and filing panels](https://github.com/afreenpoly/indian-stock-dashboard/commit/4c5404bd7384dacb3623c0e4296983fa1ac29161)
- [Module 09 - Link fictional reports, valuation sensitivity and thesis history](https://github.com/afreenpoly/indian-stock-dashboard/commit/35fe24275927f40515343f5df3d7030bfbe03c74)
- [Module 10 - Separate fictional decision cases and private journals](https://github.com/afreenpoly/indian-stock-dashboard/commit/37bc586a9c320fadbe2109243ec28036078a1939)
- [Module 11 - Replay four swing rules and monthly momentum without future fills](https://github.com/afreenpoly/indian-stock-dashboard/commit/b92ec0d9162e7a978e235841cb911e5d9dd2109f)
- [Module 12 - Review accessibility, recovery and no-spend Render configuration](https://github.com/afreenpoly/indian-stock-dashboard/commit/d56516cfac918e28634d0528b80c5967919391e6)

## Release follow-up

Added verified-terms bond cash flows and YTM, fourteen directional pattern cases plus neutral shapes, four rule summaries computed from the sample bars, evidence and expiry gates, EOD sync storage, licensed search and in-app threshold deduplication. No paid resource or deployment was activated. The original books and prompt remain ignored. Test the feed job through synthetic provider fixtures only. Review the latest GitHub Actions run before promotion. The next external step remains obtaining the Neon development project and SMTP test configuration via authorized tools. See docs/OPERATIONS.md and docs/COVERAGE.md for remaining release work.
