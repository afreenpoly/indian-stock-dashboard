# Kosha

Single Next.js application with strict TypeScript and Tailwind. Server routes own authentication, validation and access to PostgreSQL. Pure calculations live under lib. Sample mode uses fictional fixtures and no customer data. Production promotion is separate from CI.

Use Node 24 LTS. In PowerShell run `npm.cmd ci`, then `npm.cmd run dev`. Open http://localhost:3000. For verification install Chromium with `npx.cmd playwright install chromium` on Linux or use installed Chrome on Windows. Run `npm.cmd run check`.

The original workspace contained the brief and nine reference books only. Both remain private and ignored. No existing framework, tests, remote or branch history were present.

## Release and verification

Read [operations, migration and recovery](docs/OPERATIONS.md), [coverage and permissions](docs/COVERAGE.md) and [checkpoint history](PROGRESS.md). No paid services are enabled. The root Render file contains a paid job and must stay unapplied. For a free web service use docs/render-free.yaml only.

The fictional demo is available at /demo, /demo/portfolio and /demo/research/EXAMPLE. See [synthetic replay](docs/replay.json) and [screenshots](docs/screens).
