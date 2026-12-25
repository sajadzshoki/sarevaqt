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

- [ ] BIZ-1, BIZ-2, BIZ-3
- [ ] BIZ-4, BIZ-5, BIZ-6
- [ ] BIZ-7, BIZ-7b
- [ ] BIZ-8
- [ ] BIZ-9, BIZ-10, BIZ-10b
- [x] BIZ-11, BIZ-12, BIZ-13, BIZ-14
- [ ] BIZ-15 — booking notifications remain Phase 7 event-driven design work
- [x] BIZ-17 — customer showcase presentation
- [x] BIZ-18, BIZ-20 (showcase panel and manual customer reviews)
- [x] FIN-1, FIN-2, FIN-3

## Phase 6 — admin

- [ ] ADM-1, ADM-2, ADM-3, ADM-4, ADM-5, ADM-6
- [ ] ADM-7, ADM-8, ADM-9
- [ ] FIN-4, FIN-5, FIN-6, FIN-7
- [x] CMP-1, CMP-2, CMP-3, CMP-4
- [x] PKG-1, PKG-2, PKG-3, PKG-4

## Phase 7 — notifications, polish, Android, API contract

- [ ] NOT-1, NOT-2, NOT-3
- [ ] REL-1, REL-2
- [ ] Full state review, physical-device check, backend API contract
