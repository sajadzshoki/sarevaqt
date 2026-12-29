# Archived: roadmap phases 0-7 narrative

> Moved here on 2026-12-28 during the Phase 2 documentation cleanup (one commit, revertible).
> Agents do not read `docs/archive/` unless asked. Content below is verbatim unless a note says otherwise.

---

# Roadmap

Phases stop after each one: report, wait for approval. One checkbox per feature ID from
[features.md](../features.md). Checked boxes record the historical implementation/review status; they
are **not** a claim that current lint, real API, payment, legal, store or physical-device gates pass.
Current handoff results are in `docs/handoff.md`; [progress.md](../progress.md) records later changes.

## Phase 0 — audit and docs

- [x] Codebase audit, documentation set, visual baseline — 2026-12-24

## Phase 1 — foundation (no feature IDs; no visual change)

- [x] Layouts and routing (app shell + current routes; role guards arrive with auth)
- [x] Shared components (extract repeated markup, no look change)
- [x] Data layer (services: mock + api, composables, no direct JSON in UI)
- [x] Modes (`dev`, `dev:api`, `build:preview`, API-family builds); API-family guards are configured,
  but current artifact/credential scans remain open (see handoff)
- [x] Reduced dev drawer (role/test-user switch, theme, release store/version simulation); old city,
  scenario, reset, route-jump and booking/payment controls are historical and are not in the current UI

## Phase 2 — UI kit (no feature IDs)

- [x] Primitives incl. the missing design-system pieces: states (Skeleton, EmptyState, ErrorState,
      NoResults), forms (Input, Select, DatePicker, TimeSlotGrid, BottomSheet, Dialog, Toast)
- [x] Dev-only `/dev/ui` gallery (mock/dev modes; both themes and all component states)

## Phase 3 — auth and profile

- [x] AUTH-1, AUTH-2, AUTH-3, AUTH-4; AUTH-5 role selection is historical and superseded by D85/D86
- [x] PROF-1, PROF-2, PROF-3, PROF-4, PROF-5, PROF-6, PROF-7
- [x] BIZ-16, BIZ-19 — mode selection/settings and switch guards in new Phase 3 screens only;
  approved screens stay unchanged
- [x] CUS-21 — the Phase 3 online-booking filter/list labels were complemented by Phase 4 discovery,
  bookmarks and customer review paths; BIZ-20 customer management remains in the business phase

## Phase 4 — customer

- [x] CUS-1, CUS-2, CUS-3, CUS-4, CUS-5
- [x] CUS-6, CUS-7, CUS-8, CUS-9
- [x] CUS-10, CUS-11, CUS-12, CUS-13, CUS-14, CUS-15, CUS-16a, CUS-16b
- [x] CUS-17, CUS-18, CUS-19, CUS-20
- [x] CUS-22 — sheet-based multi-service booking and Back behavior (pre-Phase-5 refinement)
- [x] CUS-23 — Jalali-day horizon strip and availability states (pre-Phase-5 refinement)
- [x] CUS-24 — login return with preserved booking draft and slot recheck (pre-Phase-5 refinement)
- [x] CUS-25 — mobile header/navigation and one-time city gate (Phase 6(c) group A)
- [x] CUS-26 — booking-mode contact/location privacy projection (Phase 6(c) group B)
- [x] CUS-27 — touch gallery carousel and position dots (Phase 6(c) group B)
- [x] CUS-28 — full-screen booking presentation with safe-area footer (Phase 6(c) group B)
- [x] CUS-29 — scalable URL-driven discovery filter sheet and removable chips; `verified` is legacy
  service/URL compatibility, not a current filter-sheet control (Phase 6(c) group C)
- [x] CUS-31 — 2026-12-27 backlog items 1–13 (cover photo, Search nav/count, review modal/stars, appointments filters/pagination, booking day legend/summary/CTAs, dialog centering, header profile + nav halo, Home next/free-today/rebook + two best categories); mock/API-client scope only
- [x] CUS-32 — appointments status tabs and single header avatar menu (profile/role/theme from config; guests get login + theme), replacing the separate header controls

## Phase 5 — business and staff

- [x] BIZ-1 — direct owner creation is implemented, including empty/loading/error/retry behavior
- [x] BIZ-2 — name/category/address/phone and full business editing are implemented
- [x] BIZ-3 — owner province/city/neighborhood selection and map-pin editing are implemented
- [x] BIZ-4 — service create/edit/active writes and the service-list empty state are implemented
- [x] BIZ-5 — duration writes and the service-list empty state are implemented
- [x] BIZ-6 — price writes and the service-list empty state are implemented
- [x] BIZ-7 — schedule writes and the schedule-list empty state are implemented
- [x] BIZ-7b — the distinct quick-entry weekday/start/end workflow is implemented
- [x] BIZ-8 — percent/fixed deposit writes and the service-list empty state are implemented
- [x] BIZ-9 — staff create/edit/active/capability writes and the staff-list empty state are implemented
- [x] BIZ-10 — own-staff manual booking and status workflows are verified
- [x] BIZ-10b — own-only payload and write authorization is verified
- [x] BIZ-11 — today’s appointment counts and customer rows are verified
- [x] BIZ-12 — booking status display and transitions are verified
- [x] BIZ-13 — in-panel appointment handling is verified
- [x] BIZ-14 — manual business/staff booking with overlap checks is verified
- [x] BIZ-15 — mock booking-created/status-change events publish to the recipient-scoped local inbox
- [x] BIZ-17 — customer showcase presentation is verified in both themes
- [x] BIZ-18 — showcase panel hiding and optional catalog behavior are verified in both themes
- [x] BIZ-20 — manual add/review flow and nested customer-list error retry are implemented
- [x] FIN-1 — payment/ledger reporting and nested finance error retry are implemented
- [x] FIN-2 — month/all-time reporting and nested finance error retry are implemented
- [x] FIN-3 — dashboard income/trend presentation is verified in both themes and normal/empty/error/slow states

## Phase 6 — admin

- [x] ADM-1 — the authenticated desktop admin shell is verified
- [x] ADM-2 — existing business/user/location/category/booking/policy data management; no admin-created bookings or snapshot mutation
- [x] ADM-3 — province/city/neighborhood create/edit/active hierarchy is verified
- [x] ADM-4 — business listing and management rows are verified
- [x] ADM-5 — aggregate and per-business finance reporting is verified
- [x] ADM-6 — deposit commission defaults/overrides and ledger allocation are verified
- [x] ADM-7 — cancellation policy editing and new-booking snapshots are verified
- [x] ADM-8 — platform commission default and per-business override are verified
- [x] ADM-9 — percent/fixed limits and service/booking validation are verified
- [x] FIN-4 — per-business and platform finance totals are verified
- [x] FIN-5 — deposit commission and proportional refund reversal are verified
- [x] FIN-6 — month/all-time finance reporting is verified
- [x] FIN-7 — final accounting rows plus separate external-settlement/reversal eligibility and recording
- [x] CMP-1, CMP-2, CMP-3, CMP-4
- [x] PKG-1, PKG-2, PKG-3, PKG-4

## Phase 7 — notifications, polish, Android, API contract

- [x] NOT-1, NOT-2, NOT-3 — mock/local event-driven inbox with recipient scoping and read controls
- [x] REL-1 — mobile-first customer/owner/staff UI; admin desktop remains separate
- [ ] REL-2 — physical Android/WebView installation, deep-link and performance review; store publication
- [ ] Backend API contract and server-side authorization/privacy enforcement (expressly deferred)
- [ ] OQ-17 final package contents and price/duration matrix; OQ-23 real API-server privacy enforcement

## B–D UI audit follow-up (2026-12-24)

- [x] B — weekday schedule/cards/breaks/sticky save, staff invitations and OTP lifecycle, service multi-select, settings/dashboard/create-business UI
- [x] C — customer hero/font/category artwork/search header, 15-item infinite scroll and return state, profile theme/logout/password OTP (historical phase; current Home category grid is OQ-24)
- [x] D — meaningful Persian placeholders in shared and raw text inputs
- [x] Current TypeScript/tests/preview-build verification and mock browser checks for the handoff; branch pushed with known lint/external-verification gaps recorded in `docs/handoff.md`
- [ ] Full-repository ESLint cleanup (currently fails; see `docs/backlog.md`)
- [ ] Merge of this branch into `master` (not requested or performed in this handoff)
- [ ] Real backend/payment/deployment/device verification; no such claim is made

## Handoff UI follow-up (2026-12-24)

- [x] 19-point UI polish — current corrected browser run: 44 captures at 390px in light/dark.
- [x] BottomNav/More roles, equal 112px card photos, purple active More, and 8px nav blur — current mock browser checks passed.
- [x] Home hero accent, static header, and standalone hero-brand removal — current static-header check passed in both themes.
- [ ] Literal black header color and category-presentation conflict — see OQ-24/OQ-25 and `docs/backlog.md`.
- [ ] Full ESLint and permanent/current browser CI acceptance — see `docs/backlog.md`; old reports are historical.
