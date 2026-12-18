# Delivery log

Each checkpoint is identified by its module number in Git. Run `git log --oneline` and compare to origin/main. Source PDFs, prompt and environment stay outside Git. No production promotion from feature work.

## 01 · Foundation

Initialized private repo, shell, fictional route, CI, environment validation and test harness. No customer data or production configuration. Next is authentication and isolation.

Clean npm ci and production npm audit passed after the SMTP patch. Checkpoint requires formatting, lint, type check, unit tests, build and desktop plus 360 px browser tests. Branch rules API returned 403. Use ordinary pushes only.
