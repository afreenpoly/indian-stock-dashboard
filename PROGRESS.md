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
