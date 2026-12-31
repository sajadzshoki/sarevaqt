# سر وقت — agent guide

Read first, before code or docs: [handoff.md](docs/handoff.md), [progress.md](docs/progress.md), [backlog.md](docs/backlog.md).
Current branch/revision and real gate results are in handoff.md; older reports/artifacts are historical, not proof.
Git: do not touch `master` unless the owner asks. `stage` is the integration branch (created from `backend/b1-foundation`). Each later phase gets its own branch from `stage` and merges into `stage` only after the owner approves that phase.
Do not read [decisions.md](docs/decisions.md) or [features.md](docs/features.md) in full; search for the relevant ID or section. Agents do not read `docs/archive/` unless asked.
App: Persian RTL appointment booking; React 19 + TypeScript + Vite 7 + Tailwind 4; mock/API services.
Scope: [features.md](docs/features.md); hard rules: [rules.md](docs/rules.md); architecture/data/booking: [architecture.md](docs/architecture.md), [data-model.md](docs/data-model.md), [booking-rules.md](docs/booking-rules.md).
Backend: [backend-rules.md](docs/backend-rules.md), [backend/schema.md](docs/backend/schema.md), [backend/api.md](docs/backend/api.md).
Run: npm ci; npm run dev (mock), npm run dev:api (API); checks: npx tsc --noEmit, npx eslint ., npx vitest run, npm run build:preview.
Server: copy `.env.example` to repo-root `.env`; docker compose up -d; npm ci --prefix server; npx prisma generate and migrate deploy (in server/; Prisma CLI reads root `.env`); npm run dev:server; npm run test:server. Dev loads root `.env`; real env vars win. Local run steps: `README.md`.
Before every commit: full `eslint .` must pass with 0 errors; no rule disabling or `eslint-disable` comments without asking.
Build/deploy: npm run build (API), npm run build:myket, npm run build:bazaar; Vercel uses build:preview; see handoff.
Mock credentials are test-only; mock writes are localStorage. Never claim real API, payments, push, store, legal deployment or device verification.
UI: typed t()/fa.json, tokens in src/styles/tokens.css, logical RTL classes, no direct JSON/fetch in screens, no animation library.
Loading (spinner, not Skeleton): when a spinner is needed, use `src/assets/loader.svg` (D151). Do not replace current loading UI until asked.
Product rules: money, cancellation/refunds, permissions and privacy must follow booking-rules.md/data-model.md; never invent them. Policies/rates are admin-editable data, never constants; bookings snapshot their policy + commission; notifications are central and event-driven.
Docs: keep docs short — update the existing section instead of appending; move finished history to `docs/archive/` instead of deleting; keep decision IDs stable when moving text.
When changing features update features, roadmap, progress, decisions and relevant checklists (including launch-checklist.md); record open choices in open-questions.md.
Ask only about money, refunds, permissions, user data/privacy or costly changes; otherwise choose a sensible default and record it.
Ask all questions once at phase start; reply in Persian and keep replies short.
Do not treat a checked roadmap item or old screenshot report as current verification; rerun gates and browser checks for changed code.
Generated screenshots/logs under artifacts/ are local verification artifacts, not app assets.
CLAUDE.md delegates here.
