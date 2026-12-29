# Archived: progress history

> Moved here on 2026-12-28 during the Phase 2 documentation cleanup (one commit, revertible).
> Agents do not read `docs/archive/` unless asked. Content below is verbatim unless a note says otherwise.

---

# Progress

**Phase:** Mock front-end implementation is present for the approved BIZ/ADM/FIN scope and Phase 7 scope. The handoff has real ESLint and external-verification gaps; physical-device, real-API, real-payment and undecided package questions remain open.
The roadmap now distinguishes verified mock workflows from open items instead of treating whole
BIZ/ADM/FIN groups as complete. The approved mobile UI lock and admin desktop are preserved.
The real API-server contract was expressly deferred; OQ-17 final package contents and the price/duration
matrix remain undecided, and OQ-23 server-side privacy enforcement remains open. OQ-18..22 are
resolved in `open-questions.md`; no native Android distribution or backend implementation is claimed.

## Changes (newest on top)

- 2026-12-28 — **No bottom navigation on the user profile page.** `/profile` left the customer tab-path set in `CustomerLayout`, so the bar (which had no active tab there since D110 rendered it as a plain pill) no longer renders on the profile page; `/profile/favorites` keeps the bar as the Favorites tab destination. ProfileScreen bottom clearance changed from `pb-nav` to `pb-6`. The header avatar menu and the profile page link rows are unchanged. Gates: `tsc --noEmit` PASS, full Vitest PASS, `build:preview` PASS, ESLint on touched files clean.

- 2026-12-27 — **Generated category PNGs on Home tiles.** Five new glossy 3D category illustrations (violet/orange, 512×512 transparent) generated and saved over the icon-keyed artwork in `src/assets/media/categories/` (barber/sport/health/car/grid, covering all ten categories); the Home category grid now displays them in colour with each category's tone tint in both themes (verified, `screenshots/categories-home-{light,dark}.png`). Gates: `npx tsc --noEmit` PASS, ESLint clean, `npx vitest run` PASS (44 files / 172 tests), `npm run build:preview` PASS.

- 2026-12-27 — **Featured next-appointment card on Home.** The «نوبت بعدی شما» card no longer mirrors the My Appointments list card: it is a featured surface (primary border, floating shadow) with a gradient Jalali date tile (weekday/day/month; new jalali helpers), service names, and an امروز/فردا relative label next to the time; details/directions actions unchanged. My Appointments cards unchanged. Light/dark screenshots verified (`screenshots/home-next-{light,dark}.png`). Gates: `npx tsc --noEmit` PASS, ESLint clean, `npx vitest run` PASS (44 files / 172 tests), `npm run build:preview` PASS.

- 2026-12-27 — **Header avatar height matched to the role switch.** Added a 38px `xs` size to the shared `Avatar`; the header profile avatar now renders at exactly the segmented role switch's height (measured 38px/38px, light and dark) while its 44px trigger button keeps the minimum touch target. Gates: `npx tsc --noEmit` PASS, ESLint clean, `npx vitest run` PASS (44 files / 172 tests), `npm run build:preview` PASS. Screenshots: `screenshots/header-{light,dark}.png`.

- 2026-12-27 — **Bare (cardless) empty states.** The two illustration-led empty states (search no-results, My appointments) no longer sit inside the card background: a `bare` prop on the shared `EmptyState` renders only the PNG, text and button directly on the page background. All other empty states keep the card. Light/dark screenshots verified (`screenshots/search-empty-*.png`, `screenshots/appointments-empty-*.png`). Gates: `npx tsc --noEmit` PASS, ESLint on changed files clean, `npx vitest run` PASS (44 files / 172 tests), `npm run build:preview` PASS.

- 2026-12-27 — **Role switch returned to the main header.** The segmented customer/business switch left the profile dropdown and is back in its original header seat next to the notifications button (same component, including cover-overlay behavior; owners/staff only). The avatar menu now contains profile + theme for signed-in users and login + theme for guests. Header and open-menu screenshots in light and dark verified (`screenshots/header-{light,dark}.png`, `screenshots/menu-{light,dark}.png`). Gates: `npx tsc --noEmit` PASS, ESLint on changed files clean, `npx vitest run` PASS (44 files / 172 tests), `npm run build:preview` PASS.

- 2026-12-27 — **Empty-state illustrations + profile-menu switch label.** Added `src/assets/media/empty-state/` (`search.png`, `appointments.png`; supplied ~1.4MB 1536×1024 RGBA art optimized to ~190–203KB at 720×480 with transparency kept) and an optional `image` prop on the shared `EmptyState` (fixed aspect reserved, no layout shift; later pages reuse it the same way). Search no-results and the My appointments main empty state now show the illustrations with their existing texts and buttons unchanged — including the full-width «اولین رزروت رو از سر وقت انجام بده» CTA; the filtered-results empty state keeps the icon. The profile-menu role row now reads «اپ مشتری یا اپ کسب‌وکار» and the business label «اپ کسب‌وکار». Light and dark screenshots verified (`screenshots/search-empty-*.png`, `screenshots/appointments-empty-*.png`, refreshed `menu-*.png`). Gates: `npx tsc --noEmit` PASS, ESLint on changed files clean, `npx vitest run` PASS (44 files / 172 tests), `npm run build:preview` PASS, `git diff --check` PASS.

- 2026-12-27 — **Header avatar and profile-menu design-system fix.** The shared `Avatar` is now always a perfect circle at a fixed size (sm = 44px minimum touch target) everywhere it appears (header, profile, lists), with contradicting caller radius classes removed. Without a photo, the fallback gradient uses only design-system tokens (violet/orange/pink family, stable per user) plus the name's first letter; with no name it shows a user icon instead of a phone digit. The profile menu keeps the design-system popover surface/radius/shadow/spacing in light and dark, and its role row is the exact original segmented header `RoleSwitch` component restored unchanged. Real screenshots of the header and the open menu in both themes were captured and reviewed before this entry (`screenshots/header-{light,dark}.png`, `screenshots/menu-{light,dark}.png`). Gates: `npx tsc --noEmit` PASS, ESLint on changed files clean, `npx vitest run` PASS (44 files / 172 tests), `npm run build:preview` PASS, `git diff --check` PASS.

- 2026-12-27 — **Backlog 15–16 implemented (mock scope).** My appointments status preset is now shared equal-width tabs (all/today/upcoming/past) instead of a dropdown; exact-day, category filters and shared pagination stay. The header now keeps only the notifications button plus a single far-left profile avatar button (user photo or the shared fallback avatar) opening a config-built (`HeaderMenuItem` link/switch/action) popover menu — Go to profile, the two-state customer ↔ business/staff switch for owners/staff only, and the theme switch; guests see only Log in and theme. The separate header theme/role icon controls are removed and profile stays out of the bottom nav. Gates rerun: TypeScript PASS, ESLint on changed files clean, full Vitest and preview build rerun in this session (see below).

- 2026-12-27 — **Backlog items 1–13 implemented (mock scope).** Business cover-photo choice in owner media inputs (gallery leads with the chosen cover); Search-only bottom-nav hide-on-scroll plus total result count; business-page review button opening a centered dialog with five tappable filling stars and a comment textarea, once per own completed booking (service still enforces eligibility); My appointments empty-state first-booking button, date (preset + exact Jalali day) and category filters, and shared `Pagination` (5/page); booking day strip legend with distinct full (warning) / closed (danger) colors and the default-selected day scrolled into view, emphasized date/time and separated online-deposit rows in the summary, and full-width pay-deposit / view-my-bookings buttons; centered, height-capped dialog token (fixes review-modal overflow); profile moved from the customer bottom nav (now four items) into the header at the far physical left (profile, theme, notifications), with a blur halo behind the bottom nav; Home sections for the next active booking (details/directions), businesses free today via the availability engine (first free slot, straight to booking), rebook (previously used businesses), and only two best-in-category rows chosen by the user's visits/bookings with the first two admin-order categories as fallback. Gates rerun: `npx tsc --noEmit` PASS, `npx vitest run` PASS (**44 files / 172 tests**, +4 new), `npm run build:preview` PASS, `git diff --check` PASS; ESLint on the changed customer files is clean (full-repo ESLint debt unchanged). No real API, payment, push, store, legal or device verification is claimed.

> Only the first entry below is the current handoff audit. All later entries are historical; their old
> gate counts and PASS claims are not current proof. Entries dated 2026-12-26 are also future-dated
> relative to this 2026-12-24 audit and remain unverified notes.

- 2026-12-24 — **Handoff code/docs audit and current verification.** No app code was changed for the
  handoff. Current code was inspected against features, architecture, data model, booking rules,
  design-system and checklists; stale Nuxt/430px/animated-header/solid-nav/image-carousel statements
  were corrected or marked historical. Fresh checks: TypeScript PASS; Vitest **43 files / 168 tests**
  PASS; `build:preview` PASS; `git diff --check` PASS. Full `npx eslint .` **FAIL: 536 problems
  (533 errors, 3 warnings)**; changed TS/TSX files alone **177 problems (176 errors, 1 warning)**.
  Corrected current browser script produced **44 UI captures** at 390px in both themes; BottomNav
  **26 records**, nav blur **2 themes**, static header **2 themes**, and roles **3 scenarios** also
  passed. Favorites equal-height measurement remains open. The reduced dev drawer and legacy `verified`
  behavior were re-audited against source; `docs/backlog.md` now itemizes all 61 unchecked/partial
  launch-checklist requests. `docs/handoff.md` and `docs/backlog.md` are the current entry points; old
  reports below are historical and must not be used as current proof.

- 2026-12-24 — **Historical 19-point report (superseded by the handoff audit above):** The requested 19-point UI polish pass is documented in `docs/ui-polish-19.md` and
  implemented. All 19 items passed browser interaction/DOM checks and visual review at 390px in
  light and dark themes; 44 untracked screenshots and measurements are in `artifacts/ui-polish-19/`,
  with the per-number report at `artifacts/ui-polish-19/report.md`. Final gates passed: TypeScript,
  JSON parsing, `git diff --check`, **42 Vitest files / 164 tests**, and preview/API/Myket/Bazaar
  builds. ESLint passes for every other changed TS/TSX file; five legacy files retain 177 errors /
  1 warning versus 179 errors / 1 warning at baseline, so there is no lint increase. Verification is
  mock-browser scope only; no real backend, payment, publication, store-account, or physical-device
  claim is made.

- 2026-12-24 — B–D UI audit follow-up implemented in separate B/C/D commits after the docs-first
  scope update; Group A remains closed at commit `37e0048`. B adds scoped weekday schedule/break
  drafts, staff service selection, owner invitation/resend/cancel and OTP acceptance, settings and
  management/create-business UI. C adds the self-hosted Lalezar hero and category artwork, 15-item
  discovery pages with return state, and profile theme/logout/password OTP. D adds Persian
  placeholders to shared and raw text inputs. Browser checks covered loaded artwork/font, 15 → 30
  search items and return state, theme/logout/OTP, invitation acceptance, business creation and
  schedule break dirty state. Final gates passed: TypeScript, focused ESLint for changed non-legacy
  files, **42 Vitest files / 164 tests**, API/Myket/Bazaar/preview builds and `git diff --check`.
  The two legacy raw admin files retain their pre-existing lint debt; full-repository ESLint was not
  rerun. Verification screenshots/logs remain untracked under `artifacts/`. No real backend
  atomicity, real payments, publication, legal/public deployment, store accounts, or physical-device
  verification is claimed; master merge remains separate.

- 2026-12-24 — Group A booking availability: documented and implemented weekday hours with contained
  non-overlapping breaks, staff schedules that replace business hours, full-duration half-open interval
  checks, multi-service duration, capable-staff assignment and no-staff capacity. Added configurable
  ten-minute payment holds, booking/payment rechecks through the shared engine, occupied-time disabled
  labels, non-destructive owner impact notices and oversized-service warnings. Added Persian 24-hour
  time labels and admin hold configuration. Unit coverage includes exact break boundaries, split working
  windows, summed services, two staff, held slots, competing customers, simultaneous create/payment
  mutations and payment rechecks. Browser checks passed for customer booking/deposit payment, disabled
  occupied cells, staff assignment, persisted breaks, owner impact notices and oversized-service warnings.
  Final gates: TypeScript, focused ESLint, **39 Vitest files / 154 tests**, API/Myket/Bazaar/preview builds
  and `git diff --check`
  passed. Full-repository ESLint still has its pre-existing legacy errors (**537 errors, 3 warnings**).
  Real backend, real payments, legal/public deployment, store accounts and physical-device validation
  remain unverified; the next batch UI work (B–D) has not started.
- 2026-12-26 — Group E business identity/profile/guest return: added optional business logos to owner registration/settings and admin create/edit, public cards/detail/manage/admin surfaces, safe fallbacks and bundled seed artwork; owner/admin upload validation decodes and resizes JPG/PNG before persistence. Added account-scoped mock favorites, guest login toast with exact same-origin path/query return, optimistic/error reconciliation, Profile RTL phone alignment, and business-detail-only notification suppression. Browser checks passed for guest toast/login return, authenticated favorite reload, Home/detail logos, Profile alignment, owner/admin upload/reload/removal, invalid-image rejection and 390px admin cards. Final gates: TypeScript, focused non-admin ESLint, **36 Vitest files / 133 tests**, API/Myket/Bazaar builds, Capacitor sync and `git diff --check` passed. Legacy admin/DataTable lint debt remains unchanged; verification screenshots are uncommitted under `artifacts/`.
- 2026-12-26 — Group F launch checklist and production boundary: added `docs/launch-checklist.md` from the supplied attachment with inspected statuses/path notes and updated `AGENTS.md`; added D96. Corrected API-family build guards so `api`, `myket` and `bazaar` exclude dev panel/UI gallery/dev i18n, seed routes and mock media/graph, while mock/preview retains them. API/Myket/Bazaar artifact scans and manifest/icon checks passed; preview mock/dev retention passed. Real backend, store accounts, legal acceptance, public site and physical-device items remain explicitly open in the checklist.
- 2026-12-24 — Group D categories: added distinct image-backed tile tones and nine seeded categories using only project-owned PNG artwork; added normalized `sortOrder`, `showOnHome`, and legacy defaults across mock/API Home and Discovery. Rebuilt admin category add/edit around shared admin primitives with PNG upload, sort order, Home visibility, active state, mobile cards, and activity-log writes. Home-only hiding no longer removes categories from business registration; `all` opens unfiltered Search. Browser verification passed for nine Home tiles, loaded artwork, six distinct backgrounds, unfiltered All, admin edit/add, and desktop tables. Required 390px light/dark Home/admin/editor screenshots are in `artifacts/`. Final gates: TypeScript, focused ESLint, **33 Vitest files / 125 tests**, API/Myket/Bazaar builds and Capacitor sync passed.
- 2026-12-24 — Group C feedback workflows: added signed-in customer suggestions/criticism with editable categories, persistent mock/API services, admin filtered list/detail/status/internal-note editing, category management, new-item badge and activity-log writes. Customer projections omit internal notes in both implementations. Added opt-in mobile admin cards for feedback and app versions while preserving desktop tables; verified customer submission, filtering, note/category writes, activity and desktop behavior in the browser. Final gates: TypeScript, focused ESLint, **32 Vitest files / 122 tests**, API/Myket/Bazaar builds and Capacitor sync passed. Required 390px light/dark screenshot captures are in `artifacts/` (verification artifacts, not committed); legacy full-repo/DataTable lint debt remains unchanged.
- 2026-12-24 — Completed the approved front-end review pass and Phase 7 mock scope. Added data-backed
  Home discovery rows and working Search/category/promotion navigation, explicit-permission approximate
  nearest-business map, account-scoped recent activity, recipient-scoped local booking notifications with
  read controls and unread indicators, and Android manifest/icons/safe-area/WebView routing readiness.
  Completed the separate FIN-7 settlement regression and preserved original booking snapshots during
  combined ADM-2 schedule/status edits. Updated the feature/decision/roadmap documents and added
  `docs/review-checklist.md`. Browser checks passed: `AUTH_FINAL_OK`, `HOME_FINAL_OK`,
  `HOME_CONTROLS_OK`, `NOTIFICATIONS_FINAL_OK`, and `API_PRIVACY_BROWSER_OK` (the last used intercepted
  API responses, not a backend). Final gates: **23 Vitest files / 89 tests**, TypeScript, full ESLint,
  diff check, API build, and mock build; API artifact credential/mock-graph absence and manifest/icons
  checks passed. Physical Android, real API-server enforcement, push, store publication, and OQ-17 remain
  explicitly open.
- 2026-12-24 — Focused Phase 5/6 implementation audit (mock/browser scope only): split the roadmap
  into per-ID statuses and verified owner service/schedule/staff/payment writes, manual booking and
  customer/finance workflows, staff own-only authorization, admin dual-factor authorization, and
  admin location/policy/booking/finance persistence. Current browser regressions include
  `PHASE5_6_AUDIT_OK`, `PHASE5_6_STATES_AUDIT_OK`, `AUDIT_OWNER_LOCATION_CONTRACT_OK`,
  `AUDIT_ADMIN_LOCATION_POLICY_FINANCE_CONTRACTS_OK`, `AUDIT_PAYMENT_MODE_WRITES_OK`,
  `PHASE4_BUSINESS_OK`, `PHASE5A_WORKFLOWS_OK`, `PHASE5B_STAFF_OK`, `PHASE5B_SHOWCASE_OK`,
  `PHASE4_APPOINTMENTS_OK`, `PHASE5B_FINAL_OK`, and `PHASE6A_DATA_STATES_OK`. Light/dark management,
  showcase, dashboard, and admin scenario matrices also passed (`AUDIT_MANAGEMENT_*`,
  `AUDIT_SHOWCASE_*`, `AUDIT_DASHBOARD_*`, and `AUDIT_ADMIN_LIGHT_OK`/`AUDIT_ADMIN_DARK_OK`).
  The audit does not claim real API-server behavior. Remaining roadmap gaps are explicit: BIZ-1/2/3
  creation and owner location editing; empty service/schedule/staff collection states for BIZ-4..9;
  the distinct BIZ-7b quick-entry workflow; BIZ-20 and FIN-1/2 nested customer/finance errors render
  through `EmptyState` without retry; ADM-2 is not complete all-data management; and FIN-7 has ledger
  status display but no settlement-transition workflow. BIZ-10/10b are checked for their verified
  appointment/authorization scope, not as a claim that the staff list/schedule empty states are complete.
  FIN-3 is checked independently for the dashboard trend and its states. BIZ-15 and all Phase 7 work
  remain untouched; OQ-23 and OQ-17 remain open. Final gates passed: TypeScript, full ESLint,
  20 Vitest files / 77 tests, production build, and preview build.
- 2026-12-24 — Phase 6(c) group D, shared mobile refinements: added deterministic per-user
  gradient avatar fallbacks with the first name character or phone digit, shared by Profile,
  reviews, appointments and customer rows; enhanced the existing Jalali `DatePicker` with direct
  year/month/day selection and migrated management plus the dev date/time controls without changing
  the booking day strip; increased `--container-app` from 430px to 470px through the token while
  leaving the separate admin desktop width unchanged. Verification: TypeScript, full ESLint,
  20 Vitest files / 77 tests, both production and preview builds, `PHASE6D_AVATAR_OK`,
  `PHASE6D_PHONE_AVATAR_OK`, `PHASE6D_DATEPICKER_OK`, `PHASE6D_MANAGEMENT_DATE_OK`, and
  `PHASE6D_WIDTH_AND_ADMIN_OK`. The subsequent focused Phase 5/6 audit is recorded above.
- 2026-12-24 — Phase 6(c) group C, search filters: added a draft-based full-screen scalable sheet
  for query, neighborhood, category, mode, rating, review count, verified/open status, amenities and
  sort; removable active-filter chips with count and clear-all; URL parsing/serialization with legacy
  `online=true` support; read-only city scope with Profile → Location as the only city-change path;
  and removal of the Search category row. Mock/API discovery contracts share the new fields, custom
  URL values remain visible in the editor, and booking summaries use the D63 public projection after
  distance calculation. Verification: TypeScript, full ESLint, 18 Vitest files / 72 tests, both
  production and preview builds, `PHASE6C_C_OK`, `PHASE6C_C_STATES_OK`, and the A/B regressions.
  Real API-server filtering and privacy enforcement remain open; the client projection is not a
  substitute.
- 2026-12-24 — Phase 6(c) group B, business/booking: preserved the pushed booking/contact privacy,
  full-screen booking, gallery and service-chevron work; added the list-payload privacy regression
  coverage and verified booking payment → Back → selection → Back/close, forward history, and guest
  login draft return. Verification includes `PHASE6C_B_OK`, `PHASE6C_B_BOOKING_FLOW_OK`, and
  `PHASE6C_B_HISTORY_DRAFT_OK`. The real API server must enforce the same privacy rules.
- 2026-12-24 — Phase 6(c) group A, mobile header/navigation: preserved the pushed header-only
  controls, centered-to-right scrolling Home logo, navigation-only role switch, persistent first-use
  city gate, Profile → Location city changes, notifications destination, and untouched admin desktop.
  Verification includes `PHASE6C_A_OK` and `PHASE6C_A_VISUAL_OK`.
- 2026-12-24 — Phase 6(b) campaigns/packages: added persistent admin campaign and generic package
  management with navigation; deterministic first-N customer eligibility, customer self-redemption
  and explicit admin manual recording; idempotent package assignment/sales with signed business
  ledger entries and positive package-sale reporting totals; central entitlement resolution and
  online/manual booking `maxServices` enforcement; deterministic account timestamps; customer offer,
  business package-status and finance displays; loading/empty/error/slow states and both themes.
  D56–D60 and the data-model/booking-rule contracts are recorded. No package contents are seeded;
  OQ-17 remains open. Verification: TypeScript, full ESLint, 12 Vitest files / 50 tests, both
  production and preview builds, `PHASE6B_BROWSER_OK`, `PHASE6B_STATES_AND_DARK_OK`,
  `MOBILE_UI_OK`, `MOBILE_UI_EXTENDED_OK`, `PHASE6A_BROWSER_OK`, and `MANAGEMENT_GUARD_OK`.
  Real API-server behavior remains unverified and must enforce the same authorization,
  idempotency, ledger and entitlement contracts.
- 2026-12-24 — Approved mobile UI lock: added restrained tokenized shared-button gradients,
  highlights and pressed depth; neutral charcoal dark surfaces with faint violet tint; one shared
  sticky/scroll-glass `PageHeader` across mobile auth, customer, business and staff screens; history-
  aware Login/OTP/role Back with Home fallback and preserved booking drafts; and one persistent
  business bottom nav plus shared `px-4` / `pb-nav` padding in `BusinessManagementLayout`. Admin
  desktop structure and routes are unchanged. D53–D55 and the design-system tables record the lock.
  Verification: TypeScript, full ESLint, both builds, `MOBILE_UI_OK`, `MOBILE_UI_EXTENDED_OK`, and
  the existing Phase 6(a)/management browser regressions. Real API-server behavior remains
  unverified. The subsequent Phase 6(b) implementation is recorded above; OQ-17 final contents and
  price/duration decisions remain open.
- 2026-12-24 — Phase 6(a) admin core: added the desktop authenticated shell and combined OTP +
  password login; persistent business/user/location/category/booking/finance/policy management;
  platform and per-business commission/cancellation policies with new-booking snapshots; customer
  read-path overrides; loading/empty/error states and both themes. Strengthened business-management
  authorization so admin sessions require the dedicated dual-factor flag. Verification: TypeScript,
  full ESLint, 10 Vitest files / 43 tests, both production and preview builds,
  `PHASE6A_BROWSER_OK`, `PHASE6A_WRITES_AND_CUSTOMER_READS_OK`, `PHASE6A_DATA_STATES_OK`, and
  `MANAGEMENT_GUARD_OK`. Real API-server behavior remains unverified. The originally reported
  management-page error had no captured message; the authorization guard regression passes, but a
  different reproduction would need its error details. Phase 6(a) remains implemented and pushed;
  the subsequent approved mobile UI lock is recorded above.
- 2026-12-24 — Phase 5(b) management workflows: added routed appointments, manual-customer and
  finance panels; status transitions with the user-confirmed D47 strictly-after-`startsAt` boundary;
  persistent phone/name customers; deposit payment/refunds and proportional commission ledger entries
  (D48); staff own-only
  appointments and manual booking; owner/admin customer and finance authorization; showcase hiding;
  and scoped dashboard counts/list rows with booking-write cache invalidation; guest/customer dashboard
  reads are rejected as well. The shared customer navigation remains mounted across tabs, including
  trailing-slash URLs. D51/D52 record the routed workflow and cancellation/ledger contracts. Verification:
  TypeScript, full ESLint, 9 Vitest files / 36 tests, both production and preview builds,
  `PHASE5B_OWNER_OK`, `PHASE5B_STAFF_OK`,
  `PHASE5B_SHOWCASE_OK`, `PHASE5B_FINAL_OK`, `PHASE5B_DARK_OK`, `PHASE5B_STATES_OK`,
  `CUSTOMER_NAV_PERSISTENT_OK`, Phase 5(a), pre-Phase-5 and Phase 3/4 regressions. BIZ-15 notifications
  remain Phase 7; the real API server must still enforce the documented authorization and persistence
  contracts rather than relying on the mock.
- 2026-12-24 — Phase 5(a) scaffolding: added persistent editable business overrides, typed
  management mock/API contracts, settings/services/schedule/staff panels, booking-horizon editing,
  deep links and dashboard shortcuts. Added session-scoped management reads/writes: owners/admins
  retain full business access, while staff receive only their own bookings and staff-specific
  schedules; shared hours are read-only. Staff schedule creation/editing is restricted to their own
  staff record. Public business detail no longer exposes appointments. Showcase editing keeps
  optional catalog fields and hides booking-only controls. Booking cancellation now derives its
  actor from the session instead of trusting a client-supplied role claim. Verification: TypeScript,
  ESLint, 20 Vitest tests, both builds, `PHASE5A_AUTH_ROUTES_OK`, `PHASE5A_WORKFLOWS_OK`,
  `PHASE5A_ONBOARDING_MODE_OK`, the pre-Phase-5 booking/navigation suites, and Phase 4 business and
  appointments regressions. Phase 5 feature checkboxes remain open until the later
  appointment/customer/finance parts are complete.
- 2026-12-24 — Pre-Phase-5 customer refinements: replaced the separate booking route with a
  modal sheet on the business page; added ordered multi-service item snapshots, aggregate duration/
  price/deposit/payment/refund/commission math, capable-staff filtering, a Jalali-day horizon strip
  with closed/full/past-time states, Back/step history, and login return with draft preservation and
  stale-slot recheck. Profile now follows the supplied grouped reference with live counts, edit,
  account/program rows and business CTA; bottom navigation remains on all five main pages. CUS-22,
  CUS-23 and CUS-24 are checked; D41–D45 record the decisions. Verification: 12 Vitest tests,
  TypeScript, ESLint, both builds, `PRE5_MULTI_BACK_OK`, `PRE5_AUTH_NAV_PROFILE_OK`,
  `PRE5_STALE_SLOT_OK`, and `PRE5_STAFF_DARK_OK`; unaffected Phase 4 discovery, business and
  appointments suites also pass (`PHASE4_DISCOVERY_OK`, `PHASE4_BUSINESS_OK`, `PHASE4_APPOINTMENTS_OK`).
- 2026-12-24 — Phase 4 complete: discovery/search, business/showcase, deposit-only booking/payment,
  and appointments/reviews are implemented in four part commits. Final verification passed TypeScript,
  ESLint, seven Vitest tests, all four Phase 4 browser suites, Phase 3 smoke/edge/responsive/API
  regressions, both builds, and approved-screen visual comparison (known raster-noise floor only).
- 2026-12-24 — Phase 4 (d) appointments/reviews: added the protected customer appointments route with
  own-only booking/review data, statuses, checkout retry, cancellation confirmation and deposit-only
  refund messaging, plus completed-booking review creation. Showcase reviews use the manual-customer
  eligibility path and refresh public reviews immediately; duplicate booking reviews are rejected.
  CUS-17 through CUS-20 and CUS-21 are checked; BIZ-20 management and business no-show marking remain
  later-phase work. Verification: `PHASE4_APPOINTMENTS_OK`; D40 records the UI defaults.
- 2026-12-24 — Phase 4 (c) booking/deposit mock: added service/date/time and optional-staff
  selection, schedule/overlap slot calculation, authenticated booking creation, automatic confirmation
  for no-online-payment services, and percent/fixed deposit checkout with local success/failure and
  retry. Bookings keep service, price, deposit, paid amount, remainder, policy and commission snapshots;
  no card data or provider call is used. Persisted bookings now participate in showcase switch guards.
  CUS-10 through CUS-16b are checked. Verification: seven Vitest booking tests, `PHASE4_BOOKING_OK`,
  TypeScript, ESLint and both builds. D38/D39 record rounding, slot and checkout defaults.
- 2026-12-24 — Phase 4 (b) business/showcase: preserved the approved booking-mode layout and added
  functional services/reviews/info tabs, public business reviews, shared favorites, detail pages for
  all discovery fixtures, and conditional showcase contact/directions plus an optional catalog with
  optional durations/prices. Showcase removes booking/payment actions and amenities. CUS-6 through
  CUS-9 and the customer portion of BIZ-17 are checked; CUS-21 remains open for review creation.
  Browser verification: `PHASE4_BUSINESS_OK`; approved-screen visual comparison remains at the known
  ≤0.0063% raster-noise floor.
- 2026-12-24 — Phase 4 (a) discovery/search: added a typed mock/API discovery service and URL-driven
  city, neighborhood, text, category, online-booking and sort filters; added the customer search
  screen and connected customer navigation. Rating/review-count sorting is the default; distance
  sorting uses browser coordinates only. CUS-1 through CUS-5 are checked; CUS-21 remains open until
  showcase review creation is complete. Browser verification: `PHASE4_DISCOVERY_OK`.
- 2026-12-24 — Phase 4 question policy and payment correction recorded: questions are limited to
  money, refunds, permissions, user data/privacy, or costly-to-reverse changes; other defaults are
  recorded in decisions. The payment model is now only `none` or `deposit`: only the deposit is paid
  online, the remainder at the business, and cancellation/refunds apply only to the deposit. OQ-15
  is resolved as 100% of the deposit inside the free window; OQ-14 remains deferred to finance.
- 2026-12-24 — Phase 3 implementation completed within the confirmed scope: added auth/profile/
  settings routes and layouts; mock + API OTP, first-time password setup and password login; account
  role detection and new-account role/mode onboarding; device avatar preview/resize and persistence;
  favorites/reviews, required city/optional neighborhood, optional geolocation and distance sorting;
  business-mode settings, exact switch guards, and the new-screen online-booking filter. Password
  forgot/reset/change flows are not included. Loading, empty and error states are covered.
  Verification passed: `npx tsc --noEmit && npx eslint .`, `npm run build:preview`, `npm run build`,
  Phase 3 browser smoke/edge/responsive suites, and controlled API-production smoke
  (`PHASE3_SMOKE_OK`, `PHASE3_EDGE_OK`, `PHASE3_RESPONSIVE_OK`, `PHASE3_API_PRODUCTION_OK`).
  API artifact: `/tmp/sarevaqt-api-phase3.html`; mock artifact: `/tmp/sarevaqt-preview-phase3.html`.
  Approved screen source files were not changed; repeat visual captures showed only the known
  ≤0.0063% raster-noise floor. Full CUS-21 discovery/review creation remains later-phase work and
  is intentionally not checked off in the roadmap.
- 2026-12-24 — Phase 3 scope confirmed: mock auth with role detection; device avatar upload with
  preview/resize; manual location with optional geolocation; password setup/login only; mode
  settings/switch guards and online-booking filter in new screens only. Recorded D29–D31 and resolved
  OQ-18..22. Implementation has started; no approved screen restyle is intended.
- 2026-12-24 — Phase 2 approved. Documented the new `booking`/`showcase` business-mode rule in
  features, data model, booking rules, roadmap and decisions; tracked review/switch/contact/scope
  questions as OQ-18..22. Phase 3 is planning only; no Phase 3 code has been written.
- 2026-12-24 — Phase 2 UI kit: added `Input`, searchable `Select` (Radix popover), Jalali
  `DatePicker`, `TimeSlotGrid`, `BottomSheet`, `Dialog`, `Toast`/`ToastProvider`, `NoResults`, and
  the pulsing `Skeleton` variant. Added the lazy dev-only `/dev/ui` gallery covering the visual §9
  primitives, data states, forms, overlays and feedback in both themes, including disabled and
  bounded-date examples. Verified interactions at 360/390/430px, Jalali month boundaries, toast and
  overlay dismissal, and production gallery/dev-message exclusion; mock preview retains the gallery.
  The final six-screen baseline comparison matched exactly in both themes.

- 2026-12-24 — Step 1.5: dev panel — lazy `DevPanel` replaces the screen switcher; roles/test
  users, city, theme, scenarios, reset, route jump, custom Tehran "now" and persisted mock
  simulations. Added basic loading/empty/error states after scenario testing; normal baseline
  remains within the proven edge-noise floor; gates green.
- 2026-12-24 — Step 1.4: modes — `dev`, `dev:api`, `build:preview`, `build` scripts and Vite
  mock/API alias. Verified `dev:api` calls `/api/*`; `build:preview` contains mocks/panel, while
  `build` contains neither; baseline remains within the proven edge-noise floor.
- 2026-12-24 — Step 1.3: data layer — JSON/types moved to `mocks/` + `types/`, typed mock/API
  services, React resources/providers/composables, relative mock dates and localStorage writes.
  Screens no longer import `@/data`; baseline with the pinned visual clock differs only by the
  proven ≤~102px edge antialiasing noise.

- 2026-12-24 — Step 1.2: shared components — `AmenityTile` (renders the `li` itself so tiles keep
  equal height; first extraction broke it, caught by the baseline, fixed), `PricePill`; added to
  design-system §9. Verified: current code reproduces the baseline exactly (within the proven
  raster noise: ≤250px edge AA + a bimodal 126k gradient-dither pattern on business-dark, both
  reproduced between identical-code runs).

- 2026-12-24 — Step 1.1: layouts + routing — react-router v7, `AppLayout`, URL-driven screens
  (`/`, `/business/:id`, `/business`), view transitions + scroll restore kept, popstate handled;
  gates green; baseline compare within the proven raster noise floor (≤0.012% edge AA).

- 2026-12-24 — Phase 0 report delivered: audit, refactor plan, design-system conflicts, open
  questions; awaiting approval.
- 2026-12-24 — Docs set created/updated: features (IDs), roadmap, decisions, open-questions,
  architecture, data-model, booking-rules; rules.md unscoped from "three screens" and direct JSON
  imports; design-system.md merged states/forms/admin rules + conflict list; AGENTS/CLAUDE updated;
  root `progress.md` moved here.
- 2026-12-24 — Visual baseline: 3 screens × 2 themes at 390px → `docs/reference/baseline/`
  (+ deterministic `take-baseline.mjs`); gates re-verified: tsc, eslint, build all pass.
- 2026-12-24 — Housekeeping: `.gitignore` added (node_modules, dist); `vite.config.ts`
  `server.allowedHosts` so the preview proxy can reach the dev server.
- Stage 2 (earlier) — polish and motion pass done: hero/depth/nav/promo/radius/motion tokens,
  verified headless at 360+430px both themes; known trade-offs moved to open-questions.md.
- Stage 1 (earlier) — look and feel of the three approved screens done: tokens, i18n, API-shaped
  data, formatters, base components, Home/Business/Manage, screen switcher (now the dev panel).

- 2026-12-27 — Admin stage 2 started (checklist in `docs/backlog.md`). G1 done: permission foundation (18 sections, role presets, service enforcement, last-super-admin protection), new admin service methods (users create/favorites, review moderation, notifications/announcements, home banner, admin accounts), Users + Bookings pages rebuilt on the shared system and routed. Gates: tsc, vitest (44 files / 172 tests), build:preview green.
- 2026-12-27 — Admin stage 2 G2 done: Finance page rebuilt (summary cards, ledger, settlements record/reverse, monthly report; month/all/custom-range periods) and Settings page rebuilt on the shared form system. Old `SettlementManager` deleted. Gates green (tsc, vitest 44/172, build:preview).
- 2026-12-27 — Admin stage 2 G3 done: Packages (definitions + assignments + assign drawer), Campaigns (capacity/used/remaining + redemption drawer), Locations (province/city/neighborhood tabs with usage counts) rebuilt on the shared system; packages/campaigns services now enforce section permissions. Gates green.
- 2026-12-27 — Admin stage 2 G4 done: Reviews (hide/restore with reason, bulk hide), Notifications (templates, history, announcement drawer), Home banner (editor + live preview driving the customer promo). Gates green.
- 2026-12-27 — Admin stage 2 G5 done: Admins & roles page (presets + per-section matrix, last-super-admin protection in service), read-only Activity log page, sidebar section gating by permission. Gates green.
- 2026-12-27 — Admin stage 2 G6 done: placeholder routing removed from `AdminScreen` (unknown admin paths redirect to Overview); full 18-section screenshot verification pass (1440×900, `screenshots/admin/`) incl. stage-1 exemplars; localized booking `cancelledBy` and fully-Persian Admins description. Gates green (tsc, vitest 44/172, build:preview 4,603.99 kB).
- 2026-12-28 — Home category grid redesigned (D128): 10 unique transparent photoreal category PNGs (generated, background-removed, 512×512), 5-column uniform neutral tiles with photo ~80% + two-line labels, max 10 with «همه» last. Gates: tsc, vitest 44/172, build:preview green; light/dark screenshots in `screenshots/home-categories-*`.
- 2026-12-28 — Supplied 3D illustrations placed (D129): appointments/search/reviews empties, owner-panel appointments empty, Home hero calendar — all processed to the 720×480 empty-state canvas; verified at 390 px (`screenshots/*-empty.png`, `home-hero.png`).
- 2026-12-28 — Category tiles turned to borderless frosted glass (D130): translucent sheen + top highlight + violet shadow via tokens, static violet/orange glows behind the grid, no backdrop-filter (perf) and no border; PNG transparency re-verified. Before/after light+dark screenshots in `screenshots/home-categories-grid-*`.
- 2026-12-28 — Four more supplied illustrations placed (D131): ErrorState default retry art + offline detection (art/message swap, preloaded), business-pending art on the owner approval screen, storefront art on Favorites empty. Verified at 390 px; gates green.
- 2026-12-28 — Favorites filter converted from Select to shared Tabs (like Appointments date filter); verified at 390 px incl. tab switch + filtered-empty reset.
- 2026-12-28 — Business detail page now shows a «نوبت پیش‌رو دارید» banner (nearest active upcoming booking + count, tap → My Appointments) using the same rule as Home's next-appointment card; verified positive/negative at 390 px.
- 2026-12-28 — Home carousel cards widened +25% (business cards 160→200px, today-free 176→220px); category grid untouched; verified light/dark at 390 px before/after.
- 2026-12-28 — Business cards borderless with opaque 3D depth (layered violet shadow + edge highlights via new --business-card-shadow/business-card-3d, like category tiles but solid for readability); verified light/dark at 390 px before/after.
- 2026-12-28 — Business-card shadow much softer + slight inset bottom shade; Carousel gets pt-3/pb-5 with -my-3 so shadows fade instead of clipping (spacing unchanged); verified light/dark at 390 px.
