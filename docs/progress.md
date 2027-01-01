# Progress

**State (2027-01-02):** Mock front-end is implemented for the approved BIZ/ADM/FIN scope and the
Phase 7 front-end scope. B0–B3a and the pre-review B3b-1 catalog writes are on `stage`. B3b-1
review fixes, including dual-factor admin public-detail gating, are on `backend/b3b1-business`.
Uploads, booking APIs, payments, push, store publication and physical-device verification remain
open (OQ-23, OQ-17, REL-2; see backlog/roadmap).

## Current gates (rerun 2027-01-02)

- `tsc --noEmit` PASS; Vitest PASS (54 files / 247 tests); `build:preview` PASS; `git diff --check` PASS.
- `eslint .` PASS: 0 problems (0 errors, 0 warnings).
- Server: typecheck PASS; `test:server` PASS (7 files / 61 tests) with repo-root `.env` present, including catalog writes, ownership, forbidden fields, approval visibility, suspension, active-only counts, concurrent 409, service caps, category review, pending-claim 409, public street-address hiding, OTP-only admin public projection, dual-factor admin exact address, staff public address, admin notification isolation and isolated fail-closed env tests.

## Open gaps

- Browser re-acceptance after code changes (P0.2).
- OQ-25 literal black header; OQ-23 remaining server-side enforcement; OQ-17 package contents; OQ-10/OQ-11 push/device.
- B0-Q2 pay redirect is closed (D150) and is built in B5. Gateway, late-payment refund, list payloads and package assignment are D148.
- Favorites equal card-height measurement at 360/390/470px is still unverified.
- B2 covers auth, sessions, OTP limits and `/me`. B3a covers catalog reads. Booking routes start in B4. Real Kavenegar key is later.
- B2 and B3a are on `stage`. Pre-review B3b-1 catalog writes are on `stage`; review fixes
  for public street-address hiding, dual-factor admin public detail and admin notification
  isolation stay on `backend/b3b1-business` until the owner approves that merge. B3b-2 has not started.
- Nationwide location import waits for owner-provided files; current seed keeps the 3 current cities and never overwrites existing rows.
- B4 must return `categoryId` on bookings; see backlog item 6.

## Recent changes

- 2027-01-02 — Reran B3b-1 gates on `backend/b3b1-business` after the client D63
  leftover: mock and API client booking-mode privacy require dual-factor admin.
  OTP-only admin still gets the anonymous public projection.
- 2027-01-01 — B3b-1 tester blockers on `backend/b3b1-business`: booking-mode public
  detail treats an admin as privileged only with `adminAuthenticated=true`; OTP-only
  admin sessions get the anonymous projection. Fail-closed env tests no longer reload
  the real repo-root `.env`. A ~150KB JSON PATCH still returns 413 for B3b-2.
- 2026-12-31 — B3b-1 review fixes on `backend/b3b1-business`: booking-mode public detail
  shows a city/neighborhood `address` and hides street location; admin notification lists
  and read updates stay limited to the authenticated recipient. Branch then merged latest
  `stage` so the review fixes stay on top of the earlier B3b-1 merge.
- 2026-12-31 — Merged the pre-review B3b-1 catalog writes into `stage` after CI passed.
- 2026-12-31 — B3b-1 last fixes on `backend/b3b1-business`: category approve/reject claims a
  still-pending request inside the transaction (otherwise 409); Prisma CLI reads the repo-root
  `.env` (D166); local run steps are in `README.md`.
- 2026-12-31 — B3b-1 follow-up on `backend/b3b1-business`: active-only `serviceCount`/`search_text`,
  concurrent duplicate registration 409, service price/duration caps, approved category review
  with central admin notifications. D165. B6 should paginate admin users and businesses.
- 2026-12-31 — B3b-1 catalog writes on `backend/b3b1-business`: owner registration/edit, services,
  admin approve/reject/suspend, audit log. Uploads and ADM-3b stay in B3b-2. D164.
- 2026-12-30 — Merged B3a into `stage` after CI passed.
- 2026-12-30 — B3a create-only reference seed from `server/reference/`; optional city/neighborhood
  lat/lng drive the public approximate point. D163.
- 2026-12-30 — Recorded S3-compatible object storage for B3b; local SeaweedFS, production provider deferred. D162.
- 2026-12-30 — B3a review on `backend/b3a-catalog`: approximate public distance, capped lists,
  production reference seed, Persian search, public field omission, ADM-3a import CLI, and
  neighborhood required only when the city has active neighborhoods. D161.
- 2026-12-30 — B3a catalog reads on `backend/b3a-catalog`: locations, categories, businesses,
  services, search and home, seeded from mock data. D160.
- 2026-12-30 — Merged `backend/b2-auth` into `stage` after CI passed.
- 2026-12-30 — B2 last fixes: atomic password/`currentPassword` counters, `NODE_ENV` allow-list,
  and `graphify-out/` removed from git. D159 hardening remains: trust-proxy hop count, fail-closed
  env, 15-minute guest sessions, OTP invalidation, shared CSRF middleware, same-origin
  `SameSite=Lax` cookies, and `PATCH /me` validation.
- 2026-12-30 — Restored local UI work onto `backend/b2-auth` (D154–D158): glass quick-access
  cards, glass bottom nav, staff home, light nav sheen, appointments filters. `src/assets/loader.svg`
  is back; loading UI is still unchanged (D151).
- 2026-12-30 — D152/D153: `stage` integration branch; B2 OTP, sessions, CSRF cookie, Android
  Bearer storage, fake SMS in dev, auth/profile clients in `dev:api`.
- 2026-12-29 — D151: spinner loading (not Skeleton) is reserved to `src/assets/loader.svg`. Current
  loading UI is unchanged until asked.
- 2026-12-29 — B1 follow-up: root `.env` in dev, 4xx error codes, unhandled-error stacks in server
  logs, no query strings in HTTP logs, Compose bound to localhost, CI prisma generate + server tsc.
  B0-Q2 closed (D150).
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
