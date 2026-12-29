# Progress

**State (2026-12-29):** Mock front-end is implemented for the approved BIZ/ADM/FIN scope and the
Phase 7 front-end scope. B0 docs and B1 foundation are on `backend/b1-foundation`.
Domain API, payments, push, store publication and physical-device verification remain open
(OQ-23, OQ-17, REL-2; see backlog/roadmap). B2 waits for approval.

## Current gates (rerun 2026-12-29)

- `tsc --noEmit` PASS; Vitest PASS (51 files / 236 tests); `build:preview` PASS; `git diff --check` PASS.
- `eslint .` PASS: 0 problems (0 errors, 0 warnings) across 383 files.
- Server: `tsc` PASS; `test:server` PASS (2 tests); live health `db` and `redis` true.

## Open gaps

- Browser re-acceptance after code changes (P0.2).
- OQ-25 literal black header; OQ-23 server-side enforcement; OQ-17 package contents; OQ-10/OQ-11 push/device.
- B0-Q2 pay redirect contract. Gateway, late-payment refund, list payloads and package assignment are D148.
- Favorites equal card-height measurement at 360/390/470px is still unverified.
- B1 server has health/errors only. Auth cookies and domain routes start in B2.

## Recent changes

- 2026-12-29 — B1 foundation: Nest server, Prisma/Postgres, Redis, health, error shape, CI, shared
  frontend HTTP client. Mock UI still uses local data.
- 2026-12-29 — B0 docs only: compared every `src/services/*/api.ts` and `mock.ts` with the data-model
  contract; wrote DB schema and API gap list. No app code.
- 2026-12-28 — No bottom navigation on the user profile page (`/profile` left the customer tab paths; D139).
- 2026-12-28 — Avatar menu gains location/reviews/invite/support links + divider (D140); invite page hero
  illustration with flat `border-b` sections; Home hero headline in Pinar Bold at 32px.
- 2026-12-28 — Referral rewards (REF-2/REF-3, D138): platform-funded deposit coupons + subsidy ledger.

## History

Dated entries (2026-12-24 audit through 2026-12-28) are archived verbatim in
[docs/archive/progress-history.md](archive/progress-history.md). Older gate numbers there (e.g. 536 or 639 ESLint
problems, 168 or 206 tests) are historical snapshots, not current results.
