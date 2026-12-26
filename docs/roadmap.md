# Roadmap

Phases stop after each one: report, wait for approval. One checkbox per feature ID from
[features.md](features.md). A box is ticked only when the feature works, has all states, is checked
in both themes, typecheck/lint/build (and its tests, where they exist) pass, and
[progress.md](progress.md) is updated.

## Phase 0 — audit and docs

- [x] Codebase audit, documentation set, visual baseline — 2026-12-24

## Phase 1 — foundation (no feature IDs; no visual change)

- [x] Layouts and routing (app shell + current routes; role guards arrive with auth)
- [x] Shared components (extract repeated markup, no look change)
- [x] Data layer (services: mock + api, composables, no direct JSON in UI)
- [x] Modes (`dev`, `dev:api`, `build:preview`, `build`; mocks and dev panel out of `build`)
- [x] Preview control → dev panel (roles, city, scenarios, reset, route jump, simulations)

## Phase 2 — UI kit (no feature IDs)

- [x] Primitives incl. the missing design-system pieces: states (Skeleton, EmptyState, ErrorState,
      NoResults), forms (Input, Select, DatePicker, TimeSlotGrid, BottomSheet, Dialog, Toast)
- [x] Dev-only `/dev/ui` gallery (mock/dev modes; both themes and all component states)

## Phase 3 — auth and profile

- [x] AUTH-1, AUTH-2, AUTH-3, AUTH-4, AUTH-5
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
- [x] CUS-29 — scalable URL-driven discovery filter sheet and removable chips (Phase 6(c) group C)

## Phase 5 — business and staff

- [ ] BIZ-1 — direct owner creation is not implemented; onboarding reuses the seeded business
- [ ] BIZ-2 — name/category/address/phone editing is verified, but full business/location editing is not
- [ ] BIZ-3 — owner province/city/neighborhood selection and map-pin editing are not exposed
- [ ] BIZ-4 — service create/edit/active writes are verified; the empty service-list state remains open
- [ ] BIZ-5 — duration writes are verified; the service-list empty-state gap remains
- [ ] BIZ-6 — price writes are verified; the service-list empty-state gap remains
- [ ] BIZ-7 — schedule writes are verified; the empty schedule-list state remains open
- [ ] BIZ-7b — the basic weekday/start/end editor is verified; no distinct quick-entry workflow is verified
- [ ] BIZ-8 — percent/fixed deposit writes are verified; the service-list empty-state gap remains
- [ ] BIZ-9 — staff create/edit/active/capability writes are verified; the empty staff-list state remains open
- [x] BIZ-10 — own-staff manual booking and status workflows are verified
- [x] BIZ-10b — own-only payload and write authorization is verified
- [x] BIZ-11 — today’s appointment counts and customer rows are verified
- [x] BIZ-12 — booking status display and transitions are verified
- [x] BIZ-13 — in-panel appointment handling is verified
- [x] BIZ-14 — manual business/staff booking with overlap checks is verified
- [ ] BIZ-15 — booking notifications remain Phase 7 event-driven design work
- [x] BIZ-17 — customer showcase presentation is verified in both themes
- [x] BIZ-18 — showcase panel hiding and optional catalog behavior are verified in both themes
- [ ] BIZ-20 — manual add/review flow is verified; the nested customer-list error lacks retry
- [ ] FIN-1 — payment/ledger reporting is verified; the nested finance error lacks retry
- [ ] FIN-2 — month/all-time reporting is verified; the nested finance error gap remains
- [x] FIN-3 — dashboard income/trend presentation is verified in both themes and normal/empty/error/slow states

## Phase 6 — admin

- [x] ADM-1 — the authenticated desktop admin shell is verified
- [ ] ADM-2 — business/user/location/category/booking/policy management is partial, not complete all-data management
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
- [ ] FIN-7 — ledger rows/status display exist, but no settlement-transition workflow is implemented
- [x] CMP-1, CMP-2, CMP-3, CMP-4
- [x] PKG-1, PKG-2, PKG-3, PKG-4

## Phase 7 — notifications, polish, Android, API contract

- [ ] NOT-1, NOT-2, NOT-3
- [ ] REL-1, REL-2
- [ ] Full state review, physical-device check, backend API contract
