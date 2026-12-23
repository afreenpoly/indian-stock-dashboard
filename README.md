# Kosha

Explore an Indian investment portfolio, inspect allocation and holdings, and compare a watchlist with example research. The demo uses fictional data and requires no customer credentials or market feed.

## Try the demo locally

Use Node.js 24 LTS and npm.

```sh
git clone https://github.com/afreenpoly/indian-stock-dashboard.git
cd indian-stock-dashboard
npm ci
npm run dev
```

On Windows PowerShell, use `npm.cmd` in place of `npm` if script execution is restricted.

- [Overview](http://localhost:3000/demo) shows the sample dashboard.
- [Portfolio](http://localhost:3000/demo/portfolio) shows positions and transactions.
- [Example research](http://localhost:3000/demo/research/EXAMPLE) lets you inspect a fictional instrument.

## Architecture and checks

Next.js, TypeScript and Tailwind power the UI. [app](app) contains screens and API handlers. [lib](lib) contains portfolio calculations, market studies and replay logic. Private data uses PostgreSQL through server-side routes. See [.env.example](.env.example) for configuration names and keep credentials outside Git.

Use `npm test` for unit tests, `npm run typecheck` for TypeScript and `npm run replay` to regenerate the synthetic replay. For the full `npm run check` suite, install Chromium with `npx playwright install chromium` on Linux or use installed Chrome on Windows.

The original workspace contained the brief and nine reference books only. Both remain private and ignored. No existing framework, tests, remote or branch history were present.

## Release and verification

Read [operations, migration and recovery](docs/OPERATIONS.md), [coverage and permissions](docs/COVERAGE.md) and [checkpoint history](PROGRESS.md). No paid services are enabled. The root Render file contains a paid job and must stay unapplied. For a free web service use docs/render-free.yaml only.

The fictional demo is available at /demo, /demo/portfolio and /demo/research/EXAMPLE. See [synthetic replay](docs/replay.json) and [screenshots](docs/screens).
