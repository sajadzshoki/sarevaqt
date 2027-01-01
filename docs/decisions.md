# Decisions

Each decision: date, decision, reason. Decisions are chronological; a later decision supersedes
conflicting earlier wording. Visual decisions live in [design-system.md](design-system.md); product
rules live in [booking-rules.md](booking-rules.md). Current code and `handoff.md` govern verification
status; historical decisions are not proof that a release gate passed.

## 2026-12-24

- **D1 — Keep the existing stack: React 19, Vite 7, TypeScript strict, Tailwind CSS 4, Tabler
  icons, Vazirmatn.** The project prompt names Nuxt 4 + Vue 3, but the working instruction for this
  repository is to keep the existing stack and packages and to ask before replacing a library. The
  approved UI is React; replacing the framework would mean rewriting working screens. Assets stay
  framework-neutral (tokens.css, fa.json, API-shaped data).
- **D2 — The current UI is the visual source of truth**, above `sarvaght-design-system.md` and the
  mockups. `docs/design-system.md` describes what the code does; conflicts are listed (design-system
  §13), the look is not changed to match a document.
- **D3 — Baselines are taken with emulated reduced motion, the dev panel hidden, DPR 2, full page,
  390px.** Deterministic shots (entrance, count-up, chart, float all at final state) so later
  comparisons are stable; the dev-only control is not part of the app design. The screenshot script
  pins the mock clock to the seeded date; the app itself uses real/scenario time.
- **D4 — Tooling-only repo changes in Phase 0:** `.gitignore` (node_modules, dist, local artifacts/) and
  `server.allowedHosts` in `vite.config.ts` (preview proxy). Not product code.
- **D5 — Bookings confirm automatically** (after successful payment when payment is required);
  no business approval step. (Product prompt.)
- **D6 — Business and staff create bookings manually** (phone or walk-in) under the same overlap
  rules as online bookings. (Product prompt.)
- **D7 — Admin lives in this project** with a desktop layout. (Product prompt.)
- **D8 — Location hierarchy is Province → City → Neighborhood**, managed by admin, required for
  every business, separate from free-text address and map pin; users see businesses of their
  selected city. (Product prompt.)
- **D9 — Archived.** Full text moved to `docs/archive/decisions-superseded.md` (historical revenue-model requirement; current model is D23/D24/D48).

- **D10 — Notifications are central and event-driven:** event definition → message template →
  recipients; adding a notification is a definition, not a rewrite. (Product prompt.)
- **D11 — In mock mode OTP is the fixed test code `1234`.** Mock auth returns it as `demoCode`;
  admin/settings surfaces may display it, and this handoff lists it for mock testing. It is not a real SMS or API credential. (Product prompt + current mock implementation.)
- **D12 — Conventions:** timezone Asia/Tehran, Jalali display, week starts Saturday, money is an
  integer in Toman, "today" comes from payload `serverTime`. (Product prompt + existing rules.)
- **D13 — Modes are runtime-configured:** `dev` (mock+panel), `dev:api` (api+panel),
  `build:preview` (mock+panel), and `build`/`build:myket`/`build:bazaar` (API-family, panel disabled).
  Current artifact scans are not rerun for this handoff; see D96. (Product prompt.)

## 2026-12-24 — answers to the Step 0 questions

- **D14 — Router: `react-router` v7.** (OQ-1)
- **D15 — Shared state: React context** for session, role and selected city; no state library
  unless one becomes necessary. (OQ-2)
- **D16 — i18n stays the typed `t()` over `fa.json`.** (OQ-3)
- **D17 — UI primitives (Phase 2): Radix UI, styled with our tokens**; Reka UI in the prompt was
  the Vue equivalent. (OQ-4)
- **D18 — Admin authentication: phone OTP plus a required password.** (OQ-7)
- **D18b — Design conflicts: the current code wins** (confirms D2); accent-button contrast stays
  as approved and is revisited before release. (OQ-8)
- **D21 — Payment is per service** (`none` / `deposit`); a deposit is optional, percent or fixed,
  within admin-set limits and never above the service price. Only the deposit is paid online; the
  remainder is paid at the business. (OQ-6)
- **D22 — Cancellation policy is admin-editable data** (free window hours, deposit refund % after
  it, no-show refund %); seeds 6 hours / 0% / 0%. Refund calculations apply only to the deposit;
  a cancellation by the business refunds 100% of the deposit. (OQ-5)
- **D23 — Commission is a percent of the deposit only**, admin default with per-business
  override; no commission on refunded money; no deposit means no commission.
- **D24 — Packages are separate and additive**: they unlock pro features (e.g. more than 4
  services) through one central entitlement check; admin-defined name, price, duration, limits,
  feature flags; final contents undecided — groundwork only. (OQ-9)
- **D25 — A ledger is planned**: online payment, commission, business share, refunds, package
  sales, settlement status (FIN-7).
- **D26 — Policies, limits and percentages are admin-editable data, never constants in code.**
- **D27 — Each booking snapshots the cancellation policy and commission rate it was made under.**

## 2026-12-24 — Business mode rule

- **D28 — Every business has a `booking` or `showcase` mode.** Mode is chosen during onboarding and
  can be changed later in settings. Showcase is presentation-only: no booking button, call and
  directions instead, and an optional service catalog with optional prices. Its business panel hides
  schedule, appointments, booking finance and deposit settings. Customers can search, bookmark and
  review it like other businesses; lists identify online-booking availability and provide a filter.
  Showcase has no commission and is free for now; package limits may apply later. Switching to
  booking requires at least one service with a duration and a working schedule; switching to
  showcase is blocked while future bookings exist. Booking-mode payment and commission rules remain
  unchanged. The review path and precise switch-guard/contact details are recorded in D30 and D31.
- **D29 — Phase 3 scope and input flows.** Use mock auth with role detection; explicitly choose a
  role only for a new account. Include business-mode selection/settings, switch guards and the
  online-booking filter in new Phase 3 screens only. Avatar is a device image upload with preview
  and resize (no URL field). Location is manual with required city and optional neighborhood, plus
  optional browser geolocation for distance sorting; denial must not block the app. No map picker.
  Password setup and password login are included; forgot/reset is out of scope.
- **D30 — Manual customer reviews.** An online business can manually add a customer by phone; that
  customer can then review without a booking using `source: manual_customer`. This is the showcase
  review path. Phase 5(b) implements the BIZ-20 customer-management routes; the Phase 3 profile
  screen only lists the signed-in customer's reviews.
- **D31 — Mode-switch and showcase contact rules.** Future bookings are `confirmed` or `in_progress`
  with `endsAt` after `serverTime`, including manual bookings, excluding `cancelled`/`no_show`.
  Booking entry requires an active service with `durationMinutes > 0` and an active valid schedule
  rule (`startMinute < endMinute`). Showcase requires `phone`; directions use `mapPin` when present,
  otherwise `addressText`, and are hidden only if both are missing.

## 2026-12-24 — Phase 4 planning

- **D32 — Question policy.** Stop and ask only about money, refunds, permissions, user data or
  privacy, or changes that are costly to reverse. For everything else choose a sensible default,
  record it here, and continue. Ask all phase questions once at the start and report them with a
  recommendation. (User instruction.)
- **D33 — Discovery defaults.** Search is scoped to the selected city, with optional neighborhood,
  text/category and online-booking filters in the URL. “Best” uses rating then review count;
  distance sorting is used only when browser coordinates are available. (Phase 4 (a).)
- **D34 — Business-page defaults.** Extend the existing customer business page conditionally for
  showcase mode; the approved booking-mode layout stays unchanged. Showcase uses the same UI kit
  for contact/directions and an optional catalog with optional prices, with no booking/slot/payment
  action. Reviews and bookmarks are shared. (Phase 4 (b).)
- **D35 — Historical Phase 4 mock payment boundary (commission part superseded by D48).** Phase 4
  simulated deposit payment success/failure locally without card details or a provider. Money remains
  integer Toman and booking/payment records keep the service snapshot. The later finance implementation
  does calculate mock ledger commission; no real payment provider is contacted. (Phase 4 (c).)
- **D36 — Appointment/review boundary.** Customers see only their own appointments and reviews;
  booking-mode review requires one completed booking, while the existing manual-customer showcase
  path uses `manual_customer`. Customer cancellation follows D22/D37. Business no-show marking was
  later-phase work at Phase 4 and is implemented in Phase 5(b) under D47/D51.
- **D37 — Payment and refund correction.** Each service has either no online payment or an optional
  deposit (percent or fixed, never above the price). Only the deposit is paid online and the rest
  is paid at the business. Cancellation and refund calculations apply only to
  the deposit: 100% within the free window (OQ-15), `depositRefundPercent` afterward for
  customer/staff cancellation, `noShowRefundPercent` for no-show, and 100% for business cancellation.
  Commission remains a percent of the deposit only.
  (User correction and OQ-15 answer.)
- **D38 — Booking mock calculation defaults.** Percent deposits are rounded to the nearest integer
  Toman; invalid configurations outside admin limits or above the service price are rejected at
  booking creation, while the pure calculation remains defensively capped. A zero deposit means no
  online charge; deposit mode requires a valid value. Slots use 30-minute increments inside active schedule windows, with no buffer.
  Staff is optional and defaults to no preferred staff member. These are UI/mock defaults, not
  admin policy constants; platform policy remains in mock data. (Phase 4 (c).)
- **D39 — Checkout boundary.** A deposit booking remains in transient `checkout` until payment
  succeeds; failure leaves it retryable. No card fields or provider request are implemented. The
  customer must be signed in, and only their own bookings are returned. (Phase 4 (c).)
- **D40 — Appointments and review UI defaults.** The appointments list includes transient checkout
  rows so a failed deposit can be retried. The review form starts at five stars; booking reviews
  require a completed owned booking and one review per booking, while showcase reviews require a
  matching manual-customer record. Business no-show marking was deferred at Phase 4 and is implemented
  in Phase 5(b) under D47/D51.

## 2026-12-24 — pre-Phase-5 customer refinements

- **D41 — Sheet-based booking and Back behavior.** Booking is a modal bottom sheet on the
  business page, not `/business/:id/book`. The CTA opens with no service; tapping a service
  preselects it. Browser/Android Back closes the sheet or reverses one sheet step. The approved
  business-page appearance remains unchanged. (Phase 5 preparation.)
- **D42 — Multi-service booking aggregates.** A booking contains ordered consecutive `BookingItem`
  snapshots. Duration, price, deposit and business balance are summed; one appointment and one
  aggregate deposit payment are created. Staff must be capable of every selected service.
  Cancellation/refunds and commission use the aggregate deposit, while each item keeps its own
  snapshot and legacy single-service fields remain readable. (User requirement; extends D35/D37.)
- **D43 — Jalali availability strip and horizon.** Replace the booking date picker with a
  horizontal Jalali-day strip from `serverTime`'s today through the business horizon. The default
  `bookingHorizonDays` is 30 calendar days including today; closed/full days are disabled, past
  times hidden, and the first available day preselected. The horizon is editable in the Phase 5
  business panel. `getAvailability` supplies days and selected/first-available slots to both mock
  and API contracts. (CUS-11/CUS-23/BIZ-7.)
- **D44 — Login return draft.** Unauthenticated customers can complete the sheet draft and choose
  Login (or attempt confirmation); the app sends them to Login with a safe return target and
  preserves the draft services/date/staff/slot where possible. OTP, password and new-user
  role flows return to the same business and reopen the sheet; availability and the slot are
  rechecked before creation. (CUS-24.)
- **D45 — Navigation and Profile reference.** Keep the approved bottom navigation visible on Home,
  Search, Appointments, Favorites and Profile (including the supplied Profile reference); do not
  hide it on Favorites/Profile. Profile keeps the current tokens/components and both themes while
  adding grouped Activity/Account/Program sections, meaningful counts/subtitles, edit/account rows,
  business-panel CTA and the existing avatar upload flow. (User requirement and reference image.)

## 2026-12-24 — Phase 5 confirmed rules

- **D46 — Staff permissions.** Staff can see and manage only their own appointments and schedule;
  business owners can see and manage all business data. This is an authorization boundary for both
  mock and API contracts, not merely a hidden UI control. (Phase 5 answer.)
- **D47 — No-show transition.** Business or own staff can mark a booking `no_show` manually only
  from `confirmed` and strictly after `startsAt` in the current mock guard, not at the boundary itself.
  `freeWindowHours` is used for cancellation refund math, not this guard. The transition is terminal
  and refunds the configured `noShowRefundPercent` of the aggregate deposit. Confirmed by the user on
  2026-12-24 (OQ-12); real server behavior remains unverified.
- **D48 — Commission ledger timing.** A successful aggregate deposit payment records commission;
  a refund reverses it proportionally so net commission is rate × deposit retained by the business.
  Mock payment, cancellation and management-status paths persist these entries locally; the API
  contract returns the cancellation ledger and the API server must persist the same events. The mock
  remains local and does not contact a payment provider. (OQ-14 confirmed.)

## 2026-12-24 — Phase 5(a) panel boundary

- **D49 — Scoped panel routes.** The implemented deep links are
  `/business/:id/manage/settings`, `/services`, `/schedule`, and `/staff`; dashboard shortcuts and
  Settings navigation open them. Appointment, manual-customer and finance destinations are not
  routed as completed workflows yet. Staff management navigation contains Home and their own
  Schedule only. (Phase 5(a) scaffolding.)
- **D50 — Management authorization and payload shape.** Owners and signed-in admins can manage the
  complete business. Staff management reads contain only their own bookings, staff record and
  schedule rules applicable to them; business-wide hours remain visible but read-only. Staff can create
  or edit only a rule assigned to their own staff record. Public business detail omits appointment
  collections. Commission overrides are admin-only. The same ownership and staff-scope rules are
  required on the API server, not just in the mock or hidden controls. Booking actions likewise
  derive the actor from the session rather than trusting a client-supplied role claim. Showcase
  service editing keeps optional duration/price and hides deposit, horizon and schedule controls.
  Staff payloads omit commission configuration as finance data. (D46/D48 and BIZ-18 alignment.)

## 2026-12-24 — Phase 5(b) management workflows

- **D51 — Routed management workflows.** Supersedes the Phase 5(a) route boundary in D49:
  `/business/:id/manage/appointments`, `/customers`, and `/finance` are implemented deep links.
  Owners/admins can manage all appointments, customers and finance; staff can read and transition
  only their own appointments and create manual bookings for their own staff record. Customers and
  finance remain owner/admin-only. Showcase hides appointments and booking finance while retaining
  manual customers. The dashboard uses persisted bookings when present, keeps staff rows/counts
  scoped to the same own-staff IDs, and rejects guest/customer management reads.
  (BIZ-11..14, BIZ-18, BIZ-20 and FIN-1..3.)
- **D52 — Cancellation and ledger payloads.** Customer cancellation returns
  `{ booking, refundedAmount, ledger }`; refund entries and proportional commission reversals are
  appended idempotently by event id. Management status transitions use the same transition and
  ledger helpers. The API implementations speak these contracts, but the real API server must still
  enforce ownership, staff scope and persistence rather than relying on the mock. Notifications
  remain a separate Phase 7 event-driven design (D10/OQ-10). (D47/D48 and FIN-7.)

## 2026-12-24 — approved mobile UI lock

- **D53 — One shared mobile header and business shell.** `PageHeader` is the shared header for
  mobile auth, customer, business and staff screens. Ordinary headers are sticky and fade in the
  business-detail translucent blurred treatment after their sentinel leaves the viewport; the
  business cover retains its fixed overlay treatment and cover sentinel. `BusinessManagementLayout`
  owns the persistent business `BottomNav` and the customer-screen `px-4` / `pb-nav` clearance,
  outside the keyed outlet, so every management panel keeps the same shell and actions can scroll
  clear of the bar. The admin desktop layout and routes are not restructured. (User-approved UI pass.)
- **D54 — Restrained shared button depth and neutral dark surfaces.** The shared `Button` uses
  tokenized subtle gradients, a soft top highlight/shadow and the existing pressed transform with a
  shorter pressed shadow in both themes. Light palette values remain unchanged. Dark `bg`, `surface`,
  `surface-2`, `surface-top`, glass and backdrop tokens become neutral charcoal with only a faint
  violet tint; primary, accent, status colors, contrast and card depth remain intact. The shared
  primitive may style admin buttons, but admin desktop layout structure is unchanged. (User-approved
  UI pass.)
- **D55 — Auth Back preserves context.** Login Back returns to the previous in-app page when the
  router history index is available and falls back to Home for a direct entry. OTP and role onboarding
  use the same header and Back helper. Back navigation never clears the session-storage booking
  draft; the existing safe return target and slot recheck remain unchanged. (CUS-24 / user-approved
  UI pass.)

## 2026-12-24 — Phase 6(b) campaigns and packages

- **D56 — Structure-only package catalog.** Package definitions start empty; there are no seeded
  package contents, prices, durations, feature presets or assignment fixtures. An admin enters the
  name, integer Toman price, duration, generic limits (including optional JSON limits) and feature
  flags. Final package contents and the price/duration matrix remain OQ-17. Deactivating a
  definition prevents new sales; an existing assignment remains valid until its expiry.
- **D57 — First-N campaigns and manual recording.** The eligible cohort is active customer accounts
  sorted by `createdAt` ascending, with account id as a deterministic tie-breaker. Seed accounts have
  fixed timestamps; legacy saved accounts receive a stable fallback after the seed cohort, and new
  accounts use scenario/server time. A customer can redeem only for their own account. An admin must
  explicitly select an eligible customer for manual recording. Each customer can redeem once per
  campaign, `usedCount` is unique customers, and `remaining` is capped at zero. Repeating a redemption
  is a safe no-op.
- **D58 — Idempotent package sale and finance.** Assignment accepts an optional `idempotencyKey`;
  the mock also treats an existing active assignment for the same business/package as a retry for
  older clients. A new sale is possible after expiry. Assignment and `package_sale` ledger writes use
  stable ids and append-only idempotent storage, with name/price snapshots on the assignment. The
  business ledger amount is `-price` (the business pays), while `FinanceData.packageSales` is the
  positive absolute reporting total. Package sales remain separate from booking commission.
- **D59 — Central entitlement enforcement.** `buildEntitlements` is the single view of active
  assignments: numeric limits use the highest value, boolean flags are additive, and string metadata
  follows assignment creation order. A missing numeric limit is unrestricted. The generic
  `maxServices` limit is checked for online and manual booking creation and suppresses availability
  for an excessive service sequence. The API server must perform the same central check rather than
  relying on the mock or hidden controls.
- **D60 — Phase 6(b) routes and UI boundary.** Admin destinations are `/admin/campaigns` and
  `/admin/packages`; customer offers are `/profile/offers`; business package status is
  `/business/:id/manage/packages`. These are additive destinations using the existing shells and
  tokens. The approved mobile layout is not restructured; staff retain own-only navigation and get
  read-only service catalog access rather than service-editing permission.

## 2026-12-24 — Phase 6(c) mobile header/navigation (A)

- **D61 — Mobile header scope and role switch (header-motion portion superseded by D106/D107).** Home has only the logo/app name, notifications and
  the owner/staff role switch; the earlier centered-to-right scroll motion is historical and must not be restored.
  Other mobile headers contain only the title, notifications, role switch and Back where needed, with
  no duplicate content heading; Search uses its field as the top header control. The role switch has
  two navigation states: **customer** and the signed-in owner's/staff member's **business/staff
  workspace**. It is shown only to business owners and staff, never changes the account role, and the
  admin desktop layout/routes remain untouched. Notifications now link to the real local inbox; push
  remains outside Phase 7. (User-approved A group; inbox implemented in D74.)
- **D62 — One-time persisted city choice.** Header city selectors are removed. A fresh guest or a
  first login without a confirmed city gets one non-dismissible city dialog; confirmation persists
  `citySelected: true` in the session (and the mock account profile). Seeded accounts with an existing
  city are migrated as already confirmed, while legacy sessions without the flag are asked once.
  Subsequent city changes are only in Profile → Location; the developer-only scenario controls are not
  product navigation. (CUS-5 and user-approved A group.)

## 2026-12-24 — Phase 6(c) mobile business and booking (B)

- **D63 — Booking-mode contact privacy.** For a `booking` business, `phone`, exact `addressText`,
  `mapPin`, coordinates and directions are exposed only when the signed-in customer owns a
  `confirmed` or `completed` booking for that business, or when the viewer is an authorized owner,
  staff member or dual-factor admin (`adminAuthenticated=true`). An OTP-only admin session is not
  an authorized admin for this public projection. Other viewers receive a public projection with `contactVisibility: "public"`;
  `address` remains the city/neighborhood label and the private fields are removed at the service/data
  boundary. Showcase is unchanged and retains its existing contact/directions behavior. Customer
  Home/discovery summaries use the same public projection after distance calculation: booking-mode
  business coordinates and any extra contact fields are removed, while showcase summaries retain
  their existing payload. D69 permits only deterministic approximate `mapLat`/`mapLng` neighborhood
  positions in public summaries; exact location/contact fields remain removed. Full contact details still
  use the authorized business-detail path above.
  The mock and API client projections share the same rule; the real API server must enforce it too
  (that server-side enforcement remains a separate open item). (CUS-26.)
- **D64 — Full-screen booking and gallery presentation.** Booking keeps its existing history steps and
  `JalaliDayStrip`, but the sheet is full-screen with a fixed safe-area footer for login/confirm,
  payment or confirmation actions. Business galleries use touch swipe and position dots. The service
  price chevron is grouped and right-pointing on the right side of the price. D41 is superseded only
  for sheet presentation; its Back/draft behavior and the booking day strip are preserved. (CUS-22,
  CUS-27, CUS-28.)

## 2026-12-24 — Phase 6(c) search filters (C)

- **D65 — Scalable discovery filter contract.** The customer-filterable fields are `query`,
  `neighborhoodId`, `categoryId`, `mode`/`onlineBooking`, `minRating`, `minReviews`, `verified`,
  `open`, `amenities` and `sort` (distance uses the existing optional coordinates). Private contact
  fields, ownership, commission, gallery and other management-only fields are not customer filters.
  City remains the selected-city scope and is read-only in the full-screen sheet; changing it is only
  allowed in Profile → Location (D62). The sheet edits a draft and applies through URL params; active
  filters are removable chips with a count and clear-all, and the category row is removed. The mock
  and API discovery contracts use the same fields, with legacy `online=true` URLs still accepted.
  (CUS-29.)

## 2026-12-24 — Phase 6(c) shared mobile refinements (D)

- **D66 — Stable avatar fallbacks, unified Jalali date entry, and the app-width token.** People
  without an uploaded photo use a deterministic gradient derived from their stable user ID (with
  name/phone identity fallback where no ID is available), plus the first name character or a phone
  digit when no name exists. The existing base `DatePicker` retains its `Date | null` API and gains
  direct Jalali year/month selectors alongside day selection; management and the dev date/time
  controls use it, while the booking `JalaliDayStrip` is unchanged. `--container-app` increases by
  exactly 40px, from 430px to 470px, and the separate admin desktop layout remains unchanged.
  (User-defined D group.)

## 2026-12-24 — front-end audit completion and Phase 7

- **D67 — Scope and delivery order.** Finish the front-end in separately committed/pushed parts:
  documentation, owner/management gaps, ADM-2 existing-data editing, auth and discovery UI, mock-only
  credentials, front-end Phase 7, then the review checklist. The real backend and its API-server
  implementation are not started in this pass; the backend API contract is deferred to the user's later
  review. OQ-23 therefore remains open. Owner/management, FIN-7 and ADM-2 mock/API-client parts are
  committed separately; auth/onboarding, discovery and Phase 7 are validated and committed in their own
  parts before the final checklist.
- **D68 — Owner business creation and complete location editing.** BIZ-1/2/3 use a real owner-created
  business record rather than assigning the seeded `aria-beauty` business. Name, category, address,
  phone, mode, active province → city → neighborhood, and a map pin are required/validated according to
  the existing business rules. The pin editor is local and needs no paid provider, map API key, or
  external tile request; exact contact/location remains subject to D63/D69. Owners can edit their own
  complete business and location; staff retain own-only permissions.
- **D69 — Home discovery and approximate location.** “Best in category” uses existing rating/review
  data; recent sections use only persisted viewed/booked records. Nearest-on-map requests browser
  geolocation only from an explicit button and hides gracefully when unavailable/denied. For a public
  `booking`-mode business before a confirmed/completed booking, map summaries may contain deterministic
  `mapLat`/`mapLng` approximate neighborhood positions, but never exact `mapPin`, `addressText`, `phone`,
  or exact `lat`/`lng` coordinates; this narrowly supersedes D63's removal of all summary coordinates.
  Home search, category tiles and nearby view-all use the existing Search URL filters; the promotion
  action uses the existing customer Offers screen. No new discovery service or paid map provider is added.
  Exact location still requires the existing authorized booking/owner/staff/admin path. Showcase behavior
  is unchanged.
- **D70 — Optional first-entry name.** The first-use city dialog also offers one optional, skippable
  full-name field. Saving or skipping persists the city choice; a non-empty name is saved to the session
  and mock profile, while an empty name remains valid.
- **D71 — Mock-only admin test credentials.** Mock mode defaults to phone `09120000004`, password
  `admin-test`, and OTP `1234`; they are shown in the developer panel and admin login. The API implementation
  exports no values and API/production bundles contain neither the credentials nor the mock account graph.
- **D72 — FIN-7 settlement recording (user-confirmed).** Only admins record settlements. The app never
  transfers money: admin pays outside the app and records the payment. Eligible entries are ledger rows
  that can no longer be refunded (completed appointment, or the amount retained after cancellation/no-show).
  Settlement amount is retained deposit minus commission; package sales are excluded. Admin selects a
  business, sees eligible unsettled rows and their total, and records date, bank reference, and optional
  note. Selected rows are linked to an append-only settlement record and excluded from later eligibility;
  they cannot be settled twice or edited/deleted. The corresponding `LedgerEntry.status` is not changed:
  `settled` means the accounting event is final, while the settlement record is authoritative for external
  payment. A mistake is corrected only by an append-only reversal record with a reason. Business owners see
  settlement status and history read-only; staff see no settlement data.
- **D73 — ADM-2 boundary and Phase 7 front-end scope.** ADM-2 covers complete editing of the existing
  business, user, location, category, booking schedule/customer/staff/status, and policy data. Schedule
  and staff edits revalidate overlap/capability; status edits use the existing transition rules. Service,
  price, deposit and other financial snapshots are not rewritten, and there is no admin-created booking
  or money transfer. Phase 7 includes mock event-driven in-app notifications, polish, and Android
  readiness only. Push infrastructure, real backend enforcement, and the backend API contract stay open
  for later review.
- **D74 — Phase 7 local events and activity.** Notifications use a central local event definition,
  message template and recipient resolver. Mock booking writes emit created/status events for the
  customer, owner and assigned staff user only; the inbox supports read/unread and mark-all-read. View
  history stores only per-user business IDs/timestamps, and recent bookings come from the customer's own
  `listMine` data. These are front-end mock/in-app behaviors, not push or a backend API contract.
- **D75 — Android readiness without a native backend.** Add a web app manifest, local brand icons and
  safe-area/touch polish. Normal browsers keep `BrowserRouter`; an Android WebView user agent uses
  `HashRouter` so subpath deep links do not depend on WebView index fallback. Physical-device performance,
  installation and WebView deep-link verification remain open; no FCM, push service worker or store
  publication is included.

- **D76 — Admin rebuild is a staged shared-system pass.** ADM-10 first delivers the grouped right rail,
  global search, shared page header, DataTable, Drawer, Form system, dialogs/toasts, charts, overview and
  businesses. Other admin pages remain explicit post-approval placeholders; customer and business mobile
  layouts are not redesigned. The reference is used for look and UX only, never for its direct-store or
  authentication logic.
- **D77 — Business approval is a service invariant.** `BusinessStatus` is `pending | approved | rejected |
  suspended`. New owner booking/showcase businesses start pending; admin-created businesses start approved.
  Only approved businesses are visible in Home, discovery, map and direct public detail, and only they can
  create online or manual bookings. Owners can still edit pending/rejected records and resubmit; editing an
  approved record does not reset approval. Rejection requires a reason and emits an owner notification and
  activity-log entry. Legacy `active`/`inactive` values are migrated to `approved`/`suspended` at the mock
  boundary.
- **D78 — Approval replaces verification in the current UI.** `isVerified` is no longer exposed as a
  public badge or filter-sheet control. Approved status is the visibility rule; existing review/rating
  data remains independent of approval. Legacy `verified` URL/service filtering remains for compatibility
  and must not be treated as approval or as a current UI feature.
- **D79 — Rich admin fixtures are deterministic and shared.** Thirty-plus businesses, two-hundred-plus
  users and five-hundred-plus bookings are generated relative to scenario time, not hardcoded into table
  cells. Admin overview, tables, charts and finance use the same service records; generated records have
  stable IDs and can be edited/deactivated through the same mock/API contracts.
- **D80 — Admin presentation rules.** Tables never contain inline editors or raw storage IDs. Use friendly
  booking codes, names, Persian digits and Jalali date+time. Filters, sorting, pagination, page size,
  selection and detail state live in the URL. Destructive actions use ConfirmDialog; writes use Drawer forms
  and Toast feedback. Ledger/settlement records remain append-only; reversing a settlement makes its rows
  eligible again.
- **D81 — Permissions and activity are service-enforced.** Future admin roles use none/view/edit section
  permissions, with only super admin managing admins and last-super-admin protection. Every admin write
  records actor, timestamp, section, action and subject in a read-only activity log. This phase establishes
  the shared contracts and approval activity; the remaining role screens follow approval.

## 2026-12-24 — customer, business, mobile and release corrections

- **D82 — Theme/header correction (supersedes conflicting D53/D61; logo motion superseded by D106/D107).** The default theme is light;
  a light/dark toggle sits beside notifications in the shared header. The historical logo scroll motion
  must not be restored; the current header is static. The hero has text on the physical right and
  the calendar illustration on the physical left. Login and OTP never render a notification icon.
- **D83 — Historical Home/business presentation (Home category layout superseded by D93/D107/OQ-24).** Category artwork is
  project-owned or properly licensed transparent PNG imagery, editable by admin; icons are not a
  fallback when licensed artwork is unavailable. Business collections use touch/snap/RTL carousels;
  the current Home category grid is the explicit exception. Business galleries show every position dot,
  preserve RTL swipe/order and have no dark dot backdrop. Business info/like/share share a
  justify-between row. Service arrows are at the far left and point left.
- **D84 — Native sharing and privacy.** Share uses Capacitor Share, then Web Share API, then copy
  fallback, with the link and non-sensitive key information. Online-booking businesses never expose
  phone or exact address in share text; the existing D63/D69 contact-privacy boundaries remain in
  force.
- **D85 — Auth correction (supersedes D29/D62/D70 and AUTH-5 role selection).** Guests are never
  asked for name or city and default to Tehran. Name/city are requested only after login. Login is
  top-aligned for keyboard safety, phone input is capped at 11 digits, and OTP/password tabs show
  icon and text in a row. OTP has spaced label/boxes, a two-minute resend countdown, auto-verify,
  and SMS autofill via WebOTP on web/PWA or a Capacitor SMS user-consent plugin on Android. Profile
  edit has cancel/close and the upload label is `آپلود عکس`.
- **D86 — Direct owner registration (supersedes the earlier role-selection onboarding and pending
  owner behavior where they conflict).** Profile → Register a business opens the full registration
  form directly. It captures business/category/location/address/map/contact/photos/mode and optional
  license/other documents. Document requiredness is an admin setting, default off. New owner
  businesses become `pending`; the owner panel remains locked except status until admin approval.
  Rejected owners can read the reason, edit and resubmit. Documents are owner/admin-only. Approval
  does not enable online booking until services and active hours exist.
- **D87 — Dev panel reduction.** The dev panel is closed by default and contains panel switching
  (customer/business/staff/admin), theme toggle, test-user login and release store/version simulation.
  Scenario, date/time, data reset, arbitrary route jump and booking/notification/payment simulation
  controls are removed from the current product UI.
- **D88 — Data-driven business/booking corrections.** Business dashboard numbers/charts derive from
  the same bookings and finance records. Customers cannot cancel at/after `startsAt`; business
  cancellation remains allowed with a 100% deposit refund. Mock bookings are generated relative to
  today and past confirmed bookings are not left stale. Search displays Persian neighborhood names,
  not IDs. Cancelled/completed bookings never show a venue balance. Finance retry is error-only.
- **D89 — Android/PWA and SMS contract.** Add a Capacitor Android project and installable PWA while
  retaining the existing React/Vite web app. The backend SMS message must contain the app identifier,
  a four-digit OTP and the one-time-code marker. The backend SMS body MUST be exactly one line in
  the form `sarevaqt <OTP> one-time-code`; for example `sarevaqt 1234 one-time-code`. The app
  identifier is the literal `sarevaqt`, the OTP is four ASCII digits, and the final token is the
  literal `one-time-code` (no SSML or extra markup). The native
  SMS retriever extracts the last four digits; web uses the standard OTP credential transport.
  Real-device installation, Android share/SMS consent/autofill, PWA install and
  deep-link/safe-area behavior require physical-device verification and are not claimed from a
  container build alone. The implementation uses Capacitor 8 with `ir.sarevaqt.app`, the official
  Share plugin and Android SMS User Consent; `public/sw.js` provides the installable PWA shell and
  offline navigation fallback without intercepting API requests. `npm run cap:sync` verifies the
  web/native plugin sync, while `npm run build:android` additionally requires JDK and Android SDK.

## 2026-12-24 — content, store releases, feedback and launch corrections

- **D90 — Safe editable content pages.** The customer slugs are `about`, `terms` and `privacy`; Profile links to them and the admin sidebar has a **Content** group. Admin edits Markdown through the shared admin form/table system. The renderer supports a deliberately small allowlisted subset (headings, paragraphs, lists, bold and safe HTTP(S) links), escapes all text through React and never renders raw HTML or unsafe URL protocols. Content is read/written through `contentService` and the admin service in both mock and API modes. A dedicated cancellation/refund policy page is not inferred from this request.
- **D91 — Store builds and update policy.** `myket` and `bazaar` are separate Vite build modes with compile-time store config; ordinary `api` builds have no store modal. The installed native version code comes from Capacitor App info (`build`), not from a hardcoded web version. Only published versions newer than the installed code on the same platform are candidates. Any newer mandatory candidate takes precedence over optional candidates and cannot be closed, including a mandatory version skipped by an older client; otherwise the newest optional candidate is shown unless that exact store/version was dismissed once. Dismissal does not suppress later versions. Web/PWA never shows the modal in normal use; only an explicit non-production dev-panel store/version simulation can exercise it for testing.
- **D92 — Feedback and admin activity.** Suggestions/criticism require a signed-in user and contain an admin-editable category plus description. Feedback categories and items live behind mock/API services; internal notes are admin-only. Admin lists use shared DataTable/Drawer/form primitives, URL filters and `new` badges, and every new content/version/category/feedback write records actor, timestamp, section, action and subject in the existing activity log. The existing authenticated-admin boundary remains; restricted admin-role management is not silently implemented as part of this group. Customer-create projections remove internal notes in both implementations; the opt-in mobile card layout keeps 390px admin pages usable without changing desktop tables.
- **D93 — Category presentation and Home scope (Home presentation superseded by D107; conflict OQ-24).** Image-backed category tiles use distinct semantic tones and project-owned raster artwork; icon-only management shortcuts retain their approved gradient treatment. Seed artwork is original project-owned transparent PNG. Categories have numeric `sortOrder` and boolean `showOnHome`; legacy records default to sorted, Home-visible records. The earlier horizontal-carousel statement is historical: current Home renders the 19-point neutral compact grid, while the `all` tile opens Search without a category filter. Hidden-from-Home categories remain available to Discovery and business registration. API and mock discovery use the same normalized category contract.
- **D94 — Business identity and guest return.** Business `logoUrl` is an optional upload in owner registration, owner settings and admin create/edit, and is projected as a public summary field next to the business name. Profile name and phone are both physically right-aligned while the phone keeps LTR digit order. Guest favorite attempts do not write favorites; a toast with a Login action returns to the exact current path/query after authentication. Business-detail headers suppress notifications only.
- **D95 — Launch checklist audit boundary.** The attached checklist is documentation, not a feature backlog to implement automatically. Its status is changed only from inspected code/tests, with a path or short note; UI/mock-only items remain `[~]`. The final audit does not create missing backend, store, payment, legal-acceptance or physical-device work. `AGENTS.md` must tell agents to update this checklist whenever a related item changes.
- **D96 — API-family production boundary (historical artifact-scan claim).** The `api`, `myket` and `bazaar` builds use API services without the dev panel, UI gallery, dev-only i18n or seeded mock media/graph. `src/lib/mediaApi.ts` leaves media paths to the backend/CDN; mock/preview retains bundled artwork and test accounts. Earlier artifact scans for test credentials, seed IDs, mock service names and dev markers passed for all three builds, and manifest/icons were checked; those scans were **not rerun for this handoff**, so they are not current release evidence. This corrects the earlier mode guard that only excluded dev tools from plain `api`.

## 2026-12-24 — Group A booking availability

- **D97 — Working hours, breaks and resource capacity.** Business availability is the sum of active
  Saturday-first working windows plus any number of valid, nonoverlapping breaks contained inside
  those windows. A staff member with a defined schedule uses that schedule instead of the business
  hours; the two are never unioned. With no staff, capacity is one business resource. “Any staff”
  requires at least one active, fully capable free member and assigns that member when the booking
  is created. A selected staff member remains bound to that member. The same rules apply to online
  and manual bookings.
- **D98 — Half-open service intervals and payment holds.** The complete summed service duration must
  fit one working block and touch no break or booking. Intervals are half-open: for a 12:00–14:00
  break and a one-hour service, 11:00 and 14:00 are valid while 11:30 and 12:30 are not. Deposit
  checkout holds its resource for the admin-configurable `paymentHoldMinutes` (default 10 minutes);
  failed or expired holds release it. Booking creation and payment success use the same atomic slot
  recheck, including the current booking only as an exclusion for its own payment recheck. A real API
  server must enforce the recheck in one transaction; the local mock serializes create/manual/payment
  mutations with a shared queue and is not a production backend.
- **D99 — Disabled taken times and non-destructive edits.** Taken times are visible, clearly labeled
  and disabled/unselectable; breaks are hidden from the customer timeline. Schedule or duration edits
  never cancel or rewrite existing bookings. Owners see affected existing bookings and a warning when
  a service's duration exceeds every free working block. Pure-engine tests cover boundaries,
  multi-service durations, two staff, held slots and two customers competing for one time.

## 2026-12-24 — B–D UI audit decisions

- **D100 — Schedule draft and staff boundary.** The weekday editor submits one complete draft for
  the selected business or staff scope. Business-wide writes remain owner/admin-only; staff can
  write only their own active staff schedule and its breaks. Pending/rejected/cancelled staff are
  inactive and cannot pass existing access or booking checks.
- **D101 — Invitation lifecycle.** Owner invitations create an invited, inactive staff record and a
  mock SMS/in-app notification. Acceptance and rejection require the invitation request ID and OTP;
  acceptance alone activates the record and links the account. Resend/cancel never grants access.
  Real SMS delivery and server-side invitation enforcement remain backend work.
- **D102 — Discovery paging and return state.** Search requests 15-item pages with a 500ms mock
  loader. URL filters identify a route-local result cache; loaded pages and scroll are preserved
  for the same filter key when returning from a detail route. Existing unpaginated service consumers
  remain supported; a full browser restart is not a persistence guarantee.
- **D103 — Customer polish and form safety.** Lalezar is self-hosted under OFL; profile theme changes
  are direct, logout requires confirmation, and password setup/change verifies a dedicated OTP on the
  same page. Shared Persian placeholder fallback covers text inputs without adding placeholders to
  checkbox, hidden or file controls.

## 2026-12-24 — Floating BottomNav and Persian visual corrections

- **D104 — Measured shared navigation and focused UI polish (superseded in part by D107).** `BottomNav` is the controlled React/Tailwind
  destination for customer and business panels, with 3–5 equal item columns, RTL order, route-supplied
  `aria-current="page"`, and a 44px-or-larger target at the 360px test width. The owner business order is
  Home, Appointments, Customers, Finance, More; Packages and Settings live in More. Staff retains its three
  permitted tabs and rejected owners retain Settings-only navigation. The 66px/33px floating pill uses 16px
  side margins and safe-area clearance. One measured SVG path contains the 88×34px cubic notch and 1px border;
  `ResizeObserver` plus dynamic symmetric padding keeps the notch/orb centered on the active item and its center
  at least 75px from either edge. The 52px orb uses the specified gradient, white 24px icon and shadow. A single
  360ms `requestAnimationFrame` loop moves notch and orb together with `cubic-bezier(.22,1,.36,1)`; reduced
  motion jumps. This is the documented exception to transform/opacity-only motion. The bar uses translucent
  `glass` with an 8px backdrop blur, a visible violet border/shadow, and readable dark contrast. Related
  corrections give management Quick Access cards dimensional gradients/depth, use a fixed equal photo height
  for business cards, make the active «بیشتر» item primary/purple, and make the Profile light-mode switch visible.
  The standalone orange hero brand is removed; the hero accent and static header are governed by D106/D107.
  Existing Tabs retain their separate `slide-indicator`. Earlier header-only/hero-wordmark wording is
  superseded by D106/D107: the current header contains the static default Logo. Verification used the mock
  preview and Chromium at 360px for light/dark, RTL, staff/rejected/direct routes, 3–5-item geometry,
  Back/Forward, motion/reduced
  motion and scroll/save-bar clearance; it does not claim a real backend, payment, publication, store account,
  or physical-device check.

## 2026-12-24 — Home scroll logo correction

- **D105 — Archived.** Full text moved to `docs/archive/decisions-superseded.md` (superseded by D106). **Do not restore** the scroll-animated Home logo.

## 2026-12-24 — Home hero and static header correction

- **D106 — Split hero accent and static header wordmark (supersedes D105).** The Home hero headline is
  explicitly split into «نوبتت رو بگیر،» and «سر وقت برس»; only «سر وقت» in the second line uses `accent`,
  and the second line is `whitespace-nowrap` so it cannot break. The Home header uses the default text-color
  Logo (dark navy `text` in light mode and readable theme text in dark mode), fixed at the inline-start/right
  edge with no scroll listener, fade, transform animation, or movement. The standalone orange hero branding
  block above the headline is removed. This replaces the animated scroll-reveal behavior from D105 while
  retaining the hero accent correction; literal-black is still OQ-25.

## 2026-12-24 — Handoff code audit and current UI corrections

- **D107 — Current code wins over conflicting historical visual requests.** The Home header is static at
  the right in RTL, the standalone orange hero brand is removed, and the second hero line keeps «سر وقت»
  accented on one line. Home category tiles are the requested neutral compact four-column grid, not the
  older image-backed horizontal carousel; OQ-24 remains open if that older presentation is to be restored.
  BusinessCard photos have a fixed 112px height. BottomNav uses translucent glass plus 8px backdrop blur;
  active «بیشتر» uses `primary` in both themes. These corrections supersede conflicting portions of D61,
  D82, D93, D100–D105 and the older feature text; D105's scroll animation must not be restored.
- **D108 — Handoff verification boundary.** No app code was changed during the handoff audit; earlier uncommitted app work is included in the handoff commit. Current
  TypeScript, Vitest (43 files/168 tests), preview build and diff checks pass; full ESLint fails with 536
  problems, and the old UI-polish capture is stale at its hero selector. A corrected current browser script
  passed 44 captures, while BottomNav/blur/header/role checks also passed. These are mock/browser results,
  not real backend, payment, legal, store or physical-device verification.
- **D109 — Handoff source-audit boundary.** The current reduced dev drawer has role/user, theme and
  release-simulation controls only; older route/scenario/payment controls are historical. `verified` is
  legacy service/URL compatibility, not a current filter-sheet control. Favorites equal-height coverage
  remains open. Generated `artifacts/` are ignored local evidence, and `backlog.md` itemizes every
  unchecked/partial launch-checklist request. No app code was edited for these documentation corrections.

## 2026-12-27 — Backlog 1–13 defaults

- **D110 — Header profile and Search nav motion.** Profile is removed from the customer bottom nav (four items remain; the profile page intentionally has no active tab, rendered as a plain pill) and added to the shared header as the far physical-left control, followed by theme and notifications. The Search page only passes `hideOnScroll` to `BottomNav`, which slides the whole bar (halo included) away on scroll down past a small threshold and back on scroll up; a tokenized blur halo sits behind the bar. Superseded in part by D139: the bottom bar no longer renders on `/profile` (see D139).

- **D111 — Appointments filtering/pagination and dialog centering.** My appointments offers date-preset (all/today/upcoming/past) and exact Jalali-day filters plus a category filter resolved through the discovery summary mapping, paginated five per page with the shared `Pagination` component. The dialog token now uses a definite width inside both insets with auto margins and a viewport height cap with internal scroll, fixing overflow/off-center modals.
- **D112 — Home personalization.** "Next appointment" shows the earliest future confirmed/in-progress own booking judged by the availability engine's server time (name, Jalali date/time, status, details to My appointments, directions through the authorized detail projection). "Free today" checks up to 12 booking-mode candidates through their detail + the availability engine and shows the first free slot today, leading straight into booking for that service. "Rebook" lists previously used businesses (completed/confirmed/in-progress only). Only two best-in-category rows remain: categories scored by the user's bookings (3) and views (2), falling back to the first two categories in admin order.
- **D113 — Cover photo and review entry.** Owners/admins choose the main display photo among uploaded business photos (persisted as `gallery.coverUrl`; the public gallery leads with it and cards already use it). Business-page reviews open a dialog with five tappable filling stars and a textarea; booking-mode reviews bind to one own, not-yet-reviewed completed booking for that business, with the review service remaining the eligibility authority.

## 2026-12-27 — Appointments tabs and header avatar menu (backlog 15–16)

- **D114 — Status tabs; single avatar header menu.** My appointments replaces the date-preset dropdown with the shared equal-width `Tabs` (all/today/upcoming/past); the exact-day picker, category filter and shared pagination from item 9 are unchanged. The header keeps notifications as their own button and removes the separate theme and role controls (superseding the three-icon layout of item 11): one avatar button (user photo or shared fallback avatar) sits at the far physical left and opens a Radix-popover menu built from a typed `HeaderMenuItem` config list (link/switch/action kinds, extensible). Signed-in users get Go to profile, the two-state customer ↔ business/staff switch only when they own or work at a business, and the theme switch; guests get only Log in (returning to profile after login) and the theme switch. Profile remains out of the bottom nav.

## 2026-12-27 — Avatar and profile-menu design-system fix

- **D115 — Avatar circle, token gradients, original role switch restored in the menu.** The shared `Avatar` is always a perfect circle at a fixed size (sm = 44px, the minimum touch target) in the header, profile and lists; contradicting caller `rounded-*` classes were removed. Fallback gradients are built only from design-system tokens (violet/orange/pink family, stable per user identity); a named user shows the name's first letter and a nameless user shows the user icon instead of a phone digit. The profile menu restores the exact original segmented header `RoleSwitch` component unchanged (the interim token-`Switch` row and the `size-10` avatar override from D114 are gone), and the menu follows the shared popover surface/radius/shadow/spacing tokens in both themes. Verified with real screenshots of the header and the open menu in light and dark themes (`screenshots/header-{light,dark}.png`, `screenshots/menu-{light,dark}.png`) before committing.

## 2026-12-27 — Empty-state illustrations; menu switch label

- **D116 — Empty-state illustrations through the shared EmptyState; menu switch label.** `EmptyState` gains an optional decorative `image` prop: a bundled transparent PNG from `src/assets/media/empty-state/` with its 720×480 aspect reserved via width/height attributes (no layout shift), rendered instead of the info icon with `alt=""` because the message text carries the meaning. Search no-results (`search.png`) and the My appointments main empty state (`appointments.png`, first-booking CTA button kept) use it; the filtered-results empty state and every other usage keep the icon, so future pages adopt images the same way. Supplied art was optimized from ~1.4MB at 1536×1024 to ~190–203KB at 720×480 with transparency kept. The profile-menu role row label now reads «اپ مشتری یا اپ کسب‌وکار» and the business button label «اپ کسب‌وکار» (previously «پنل کسب‌وکار»). Verified with light+dark screenshots of both empty states and the refreshed open menu (`screenshots/*-empty-{light,dark}.png`, `screenshots/menu-{light,dark}.png`) before committing.

## 2026-12-27 — Role switch returns to the main header

- **D117 — Role switch returns to the main header.** The customer ↔ business/staff segmented switch leaves the avatar menu and returns to its original header seat beside the notifications button — the same `RoleSwitch` component unchanged, including the `overPhoto`/`onSurface` cover behavior, visible only to owners/staff. The avatar menu (still built from the `HeaderMenuItem` config) now holds only profile + theme for signed-in users and login + theme for guests. This supersedes the menu-placement parts of D114–D116; the labels stay («اپ مشتری» / «اپ کسب‌وکار», group aria-label «اپ مشتری یا اپ کسب‌وکار»). Verified with light+dark screenshots of the header and the open menu (`screenshots/header-{light,dark}.png`, `screenshots/menu-{light,dark}.png`) before committing. Superseded in part by D140: avatar-menu contents updated (see D140).

## 2026-12-27 — Bare (cardless) illustration empty states

- **D118 — Image-led empty states render without the card surface.** The `EmptyState` `bare` prop drops the `Card` wrapper so the illustration, message and action sit directly on the page background; search no-results and the My appointments main empty state use it (D116 images, texts and buttons unchanged). Every other `EmptyState` usage keeps the card. Verified with light+dark screenshots (`screenshots/search-empty-{light,dark}.png`, `screenshots/appointments-empty-{light,dark}.png`) before committing.

## 2026-12-27 — Header avatar height matches the role switch

- **D119 — Header avatar visual height equals the role switch (38px).** The shared `Avatar` gains an `xs` size (38px) used only by the header profile trigger, whose button stays 44px so the touch target is unchanged; the segmented `RoleSwitch` beside it is 38px tall, so the two now sit at equal height in the header (measured 38/38 in both themes). `cn` stays plain `clsx` per project convention — no class-override tricks; the size is a real component variant.

## 2026-12-27 — Featured next-appointment card on Home

- **D120 — Home «نوبت بعدی شما» card differs from My Appointments cards.** The Home next-booking card is a featured surface (primary-tinted border, floating shadow) led by a gradient Jalali date tile (weekday, day, month via new `formatJalaliWeekday`/`formatJalaliMonthName` helpers), followed by business name + status, service names, and time with a relative امروز/فردا label when applicable. My Appointments keeps the standard list card (cover thumb, meta rows, status actions) unchanged; the Home card's details/directions actions are unchanged too. Verified with light+dark Home screenshots (`screenshots/home-next-{light,dark}.png`).

## 2026-12-27 — Generated category artwork on Home tiles

- **D121 — Generated 3D category PNGs; Home grid shows them in colour.** The five icon-keyed category illustrations (grid/barbell/scissors/heart/car, shared by the ten categories) were regenerated as glossy 3D clay illustrations in the violet/orange brand palette — 512×512 transparent PNGs under the same filenames in `src/assets/media/categories/`, replacing the earlier flat local drawings. The Home category grid now passes each category's artwork (`imageUrl` + its tone tint) instead of neutral line icons, so tiles show the coloured illustrations in both themes; the previous neutral/grayscale grid treatment is superseded for the grid (section headers already used the same artwork files). The folder README records the generated provenance; admin uploads can still replace any file.

## 2026-12-27 — Admin stage 2: permission foundation + Users & Bookings

- **D122 — Section permissions cover every admin section; roles are presets over one map.** `AdminSection` now spans all 18 panel sections and `adminReady` enforces none/view/edit at the service boundary for every admin method (reads = view, writes = edit). Admin accounts carry a role preset (super admin / operations / finance / content / viewer) that expands to a full section map, or a custom map edited per section; legacy admins without a map keep full access. The last active super admin cannot be deactivated or demoted (`admin:last_super_admin`), and an admin cannot deactivate themselves. New service surface landed with this group: `createUser`, `getUserFavorites`, review moderation (`getReviews`/`setReviewHidden` over an override store — hidden reviews leave public business lists and are flagged in the customer's own profile), notifications history + announcement publishing (one inbox copy per recipient), the editable Home banner record (inactive hides the customer promo), and admin account management. Users and Bookings pages are rebuilt on the stage-1 shared system (DataTable, form drawers, confirm dialogs, toasts); bookings stay edit-only — admins still cannot create bookings, and booking edits keep the existing slot-availability and transition rules in the service.

## 2026-12-27 — Admin stage 2: Finance & Settings

- **D123 — Finance is one ledger, four views; settings stay snapshot-scoped.** The Finance page derives everything from the same append-only ledger: summary stat cards with monthly sparklines (clicking a card opens the ledger filtered by view), the full ledger with type/business/status filters, settlements (record/reverse rebuilt on the shared system; the old `SettlementManager` is deleted, `SettlementHistoryList` stays for the owner panel), and a monthly report grouped from the same entries. Period is month/all or a custom URL range (`from`/`to`, also honoured from Overview deep links), recomputed client-side from the same entries. Settings (cancellation window and refund percents, deposit min/max percent and fixed, default commission, payment-hold minutes, business-document requirement) moved onto the shared form system; per D-ADM policy snapshots, changes still apply only to new bookings.

## 2026-12-27 — Admin stage 2: Packages, Campaigns, Locations

- **D124 — Packages/campaigns keep their service rules; pages become thin shared-system shells.** Package definitions and assignments, campaign capacity/redemption, and location hierarchy moved onto DataTable + form drawers. Section permissions now also gate `packageService`/`campaignService` admin methods (`packages`/`campaigns` view/edit; business-member paths unchanged, admin sessions on member paths still need the section view). Assignments keep the idempotency key generated per drawer session; campaign limits below the used count stay rejected by the service; locations show live usage counts and deactivate instead of deleting, with an in-use hint in the editor.

## 2026-12-27 — Admin stage 2: Reviews, Notifications, Home banner

- **D125 — Moderation, announcements, and the banner are single-record admin tools over the G1 services.** Reviews lists every review (seeded + customer-created) with star rating, visibility filter, and hide/restore — hiding needs a reason, applies through the moderation override store, removes the review from public business pages (and flags it in the customer's own profile), and supports bulk hide with one shared reason. Notifications shows the event/template catalogue with per-event recipients, the full history (recipient resolved to name/phone, read state, kind filter), and an announcement drawer (title/body to all active customers or one user; one inbox copy per recipient). The Home banner page edits the same record the customer Home reads — discount percent, subtitle, image, active flag — with a live PromoBanner preview; inactive hides the banner in the app.

## 2026-12-27 — Admin stage 2: Admins & roles, activity log, nav gating

- **D126 — Roles are presets over one permission map; the sidebar mirrors service enforcement.** The Admins page creates/edits admin accounts with a preset (super admin / operations / finance / content / viewer) or a per-section none/view/edit matrix over all 18 sections; changing any cell re-derives the preset label (custom when it diverges). Presets expand to full maps in the service layer (D122), writes require edit, and the last active super admin cannot be deactivated or demoted. The layout sidebar hides `none` sections (legacy admins without a saved map keep the full nav) and the header profile shows the admin's actual preset label instead of a hardcoded «مدیر ارشد». The Activity page is read-only over the same append-only records every write path appends (actor, timestamp, section, action, subject, metadata).

## 2026-12-27 — Admin stage 2: full-panel verification & routing cleanup

- **D127 — No placeholder routing left; every admin route is a real page, verified by screenshot.** `AdminScreen` no longer keeps the stage-1 placeholder map: all 18 sections (plus the content-slug routes) render real screens, and an unknown `/admin/*` path redirects to the overview instead of rendering a stub. The whole panel was re-verified end-to-end (G1–G5 builds plus the stage-1 exemplars) with a 1440×900 screenshot pass (`shots/shoot-admin.mjs`, PNGs in `screenshots/admin/`): users, bookings (incl. detail drawer), finance (summary/ledger/settlements/report), settings, packages, campaigns, locations, reviews, notifications, home banner, admins, activity, businesses, categories, content, support, feedback, app versions, overview. Verification fixes landed with it: booking detail shows the canceller as a localized role («مشتری/کسب‌وکار/کارکنان») instead of the raw code, and the Admins page description is fully Persian. Note the screenshot harness seeds demo rows (package definitions/assignments, announcement history, campaigns) into localStorage for the pages whose stores are intentionally empty until real UI writes exist — the app itself still ships those stores empty; seeds never ship.

## 2026-12-28 — Home category grid: unique transparent photos, uniform neutral tiles

- **D128 — One photorealistic transparent photo per category; the grid chrome carries no per-category colour.** The five clay artworks (shared by ten categories) were replaced with ten unique studio-style subjects (scissors+comb, makeup set, dumbbell, sneakers+jump rope, stethoscope, towels+oil, car, spray+sponge, toolbox, mixed objects for «همه»), generated on a plain background and converted to true transparent 512×512 PNGs (background removed programmatically; 95–184 KB each) in `src/assets/media/categories/`. Seed records point at them per category and `categoryArtworkById` is the no-image fallback, so admin image replacement (`CategoryImageInput`) still wins. The Home grid is now five columns at 390 px: one soft neutral rounded-square tile (surface/border/shadow tokens, same in light and dark) holding the photo at ~80%, label below the tile clamped to two lines with a fixed two-line height so rows stay equal, `pressable` press feedback. At most 10 tiles render and «همه» is pinned last, opening the unfiltered search (the rest); the `tone` field stays in the data but the Home grid no longer uses it.

## 2026-12-28 — Supplied 3D illustrations for empty states and the Home hero

- **D129 — User-supplied transparent 3D illustrations become the empty-state art set.** Five provided illustrations (already alpha-transparent) were cropped/optimized to the existing 720×480 empty-state canvas (nearest-opaque colour fill + 1 px alpha erosion so no dark fringe shows on light surfaces) and placed where their semantics fit: «No Appointments» → customer appointments empty (`empty-state/appointments.png`), magnifier/no-results → search empty (`empty-state/search.png`), no-reviews chat → business reviews empty + profile «my reviews» empty (`empty-state/reviews.png`, new), calendar+clock (positive) → owner-panel appointments empty on the dashboard latest list and the appointments panel (`empty-state/manage-appointments.png`, new), and calendar+clock with the fuller scene → Home hero illustration replacing `calendar.webp` (`illustrations/calendar.png`, 720×520). The staff-panel inline fallback keeps the info icon (small contextual hint, no illustration slot there). Verified by 390 px screenshots in `screenshots/` (appointments/search/reviews/manage empties + hero).

## 2026-12-28 — Home category tiles are borderless frosted glass

- **D130 — Glass tiles without borders or backdrop blur.** The uniform neutral tiles (D128) became frosted glass: a translucent top-to-bottom sheen gradient (`--glass-tile-top/bottom`), a bright inset top highlight, and a soft violet-tinted shadow, all tokenized per theme in `tokens.css` (`@utility glass-tile`). Two static radial glows (violet behind the first row, orange behind the last) sit behind the grid so the transparency reads. There is deliberately **no `backdrop-filter`** on tiles or glows — the translucent gradient alone reveals them, keeping scroll smooth on mid-range phones — and **no border**: the tile edge comes only from the sheen falloff and shadow. Dark mode uses a low-opacity white fill (10%→4%) with the same highlight/shadow treatment. All ten category PNGs were re-verified truly transparent (alpha-0 corners, no opaque white frame). Labels stay below the tiles on the page background, so contrast is unchanged.

## 2026-12-28 — Error/approval/favorites states get the supplied 3D illustrations

- **D131 — Retry art is ErrorState's default; offline swaps art+message; pending and favorites empties get their art.** Four more supplied transparent illustrations were processed to the 720×480 empty-state canvas and placed by meaning: warning+retry → `ErrorState` default image (replacing the info icon at every call site; callers may still pass `image`); phone/no-internet → `ErrorState` offline variant; clipboard+shield → owner approval screen while pending (`BusinessApprovalStatus`, pending only — rejected/suspended keep their alert/badge treatment); storefront+briefcase → Favorites empty (user-chosen placement). `ErrorState` now listens to browser `online`/`offline`: while offline it shows the offline artwork and the `common.offline` message instead of the caller's message (retry button unchanged), and preloads the offline artwork on mount so the swap never renders a broken image. Verified at 390 px (`error-retry`, `error-offline`, `business-pending`, `favorites-empty` screenshots; harness `shots/shoot-states.mjs`).

## 2026-12-28 — Favorites filter is tabs, like Appointments

- **D132 — One filter pattern per list screen: tabs.** The Favorites mode filter (all / online booking / showcase-only) changed from a `Select` dropdown to the shared `Tabs` component with the sliding underline, matching the Appointments date filter. Same values, same filtering and the same filtered-empty reset action; only the control changed (`FavoritesScreen`).

## 2026-12-28 — Business page surfaces the customer's upcoming appointment there

- **D133 — «نوبت پیش‌رو دارید» banner on the business detail page.** When the signed-in customer has an active upcoming booking with the viewed business (confirmed/in-progress starting in the future — the same `nextActiveBooking` rule as Home's «نوبت بعدی شما»), a soft success-tinted banner appears directly under the business header: nearest appointment's day (امروز/فردا/date), time and service, plus «و {count} نوبت دیگر» when more exist. The whole row navigates to My Appointments. No banner renders without such a booking, and checkout holds are not counted (not yet confirmed).

## 2026-12-28 — Home business cards are wider (+25%)

- **D134 — Carousel card width: `w-40` → `w-50` (160px → 200px), today-free cards `w-44` → `w-55` (176px → 220px).** User asked for Home cards ~20–30% wider; +25% (mid-range) was applied to all Home carousels (`BusinessCarousel`, nearby, and the «همین امروز وقت خالی دارن!» cards) so the relative sizing between card types is preserved. Card internals unchanged (photo height stays the shared `--business-card-photo-height` token, so photos get a wider aspect). The 5-column category grid is untouched. Verified at 390 px in light/dark before/after (`shots/shoot-home-cards.mjs`).

## 2026-12-28 — Business cards: borderless, opaque 3D face

- **D135 — `BusinessCard` (and Home's today-free cards) lose their border; depth comes from shadow instead.** New per-theme `--business-card-shadow` token + `business-card-3d` utility in `tokens.css`: bright inset top edge, faint inset bottom shade and a layered violet-tinted drop shadow — the same depth language as the frosted category tiles (D130), but on the existing opaque `bg-gradient-card` surface, so card text stays fully readable (no translucency, no backdrop-filter). Applied to `BusinessCard.tsx` and the `TodayFreeSection` card in `HomeScreen.tsx`; other bordered surfaces (tabs, tiles, chips) unchanged. Verified before/after at 390 px in light and dark (`home-cards-bordered-*` → `home-cards-borderless3d-*`).

## 2026-12-28 — Business-card shadow softened and no longer clipped by carousels

- **D136 — Softer `--business-card-shadow`, a touch of inner shadow, and room for it inside `Carousel`.** User reported the D135 shadow was cut off in Home sections and asked for much less shadow plus a little inner shadow. (1) Drop layers reduced in both themes (light: single soft violet ambient; dark: gentler black + faint violet), keeping the inset top highlight and adding a soft inset bottom shade (`inset 0 -6px 8px -6px …`). (2) `Carousel` (`overflow-x-auto` clips vertical overflow) now has `pt-3 pb-5 -my-3` instead of `pb-2`: 12/20px of internal room so the shadow fades out before the container edge, with negative margins keeping section spacing pixel-identical. Verified before/after at 390 px, light/dark, on the nearby/overall-best sections (`home-shadow-clipped-*` → `home-shadow-soft-*`; harness `shots/shoot-home-shadow.mjs`).

## 2026-12-28 — Referral codes & records (foundation, no money)

- **D137 — Every user and business owns one immutable 5-char code; referrals are records, entry is once and pre-first-booking.** Codes use uppercase letters + digits excluding `0,O,1,I,L` (31-char alphabet), unique across both pools (single namespace), assigned at account/business creation, never changed; seeded accounts/businesses are backfilled deterministically in the mock layer (`lib/referral.ts` seeds the PRNG from the owner id; runtime-created owners get a random unique code checked against the directory). A new `ReferralService` (`src/services/referrals/{mock,api}.ts`, exported via the `@/services` barrel like every domain) owns: `previewCode` (existence/format only, for inline hints — an invalid code shows a clear message but never blocks login), `applyCode` for the signed-in user, `getMine` (my code, invited users with status and **no phone numbers**, who referred me, `canEnterCode`), `getForBusiness` (owner/admin only), and admin list/counts. Entry rules in one shared mock-store function used by profile entry and by auth at account completion: unknown/malformed code → `invalid_code`; own user code or a code of a business the invitee owns → `self_referral`; an existing record for the invitee → `already_referred` (entered once); any existing booking for the invitee → `too_late` (only before the first booking). A successful entry stores `{referrerKind: user|business, referrerId, inviteeUserId, code, status: registered, createdAt}` — status `qualified` is Part B (D138). Surfaces: optional code field on the login screen (prefilled from `?ref=`), carried through OTP (incl. resend) into the post-OTP details screen and into `completeOnboarding(phone, role, businessMode?, referralCode?)` (auth applies it best-effort at account creation/existing-account return; invalid codes are ignored there, the field-level preview is where the message shows); for existing-account password/OTP logins the pending code is applied best-effort after authentication. A capture effect in `App` stores `?ref=` from any route (web/PWA/deep link) as the pending code; store installs (Myket/Bazaar) are **not** assumed to preserve it — the share text therefore contains both the link and the written code. Share text/URL are built in `lib/referral.ts` over a config base URL (`VITE_SITE_URL`, falling back to the current origin) and shared via the existing native-share helper. Profile gets a «دعوت از دوستان» screen (`/profile/invite`, linked from Profile) with code/copy/share/invitees and the enter-code form while eligible; the business panel dashboard shows the business code with copy/share and brought-customer counts; admin gets a `referrals` section (list with status/kind/search filters + per-referrer counts). No money moves in this part. Tests: code format/alphabet, deterministic backfill stability and global uniqueness over seeds, assignment at signup, single-use, self-referral (user and own-business), invalid code, too-late after first booking, no phone numbers in `getMine`.

## 2026-12-28 — Referral rewards: platform-funded deposit coupons

- **D138 — One coupon per threshold crossed; the platform funds the discount; refunds follow the money actually paid.** Settings live on `PlatformPolicy` (all admin-editable, defaults: enabled, 20% off, 2 qualified invites required, max 1 coupon per user, optional max-discount cap in Toman, `limitToCommission` off) and are validated in the admin policy path. A referral becomes `qualified` when the invitee's online booking first reaches `completed` (hooked in the mock management/admin status transitions; the API contract makes it server-side); business referrers only count/report, and a referrer who owns a business never earns. At qualification time, `floor(qualifiedCount / required)` (capped by max-coupons) determines earned coupons; issuing stamps a settings snapshot onto the coupon, and each coupon booking stamps its own snapshot (`referralCouponId`, `referralDiscountAmount`, `referralSettingsSnapshot`) — later setting changes never rewrite either. Money rules (explicit, scoped override of D42's "refunds/commission on the aggregate deposit" **for coupon bookings only**; non-coupon bookings are unchanged because paid == deposit there): discount = percent of the full deposit, capped by the coupon's max-discount and, when `limitToCommission` is on, by that booking's commission, and never above the deposit; the customer pays deposit − discount (`Payment.amount` / `paidTotal`), the venue balance stays price − full deposit, and the business share is still computed on the **full** deposit — e.g. deposit 100k, commission 10%, 20% coupon: customer pays 80k, business share 90k, platform net −10k. The subsidy is an append-only `referral_subsidy` ledger entry (−discount at payment); `FinanceData` gains `referralSubsidy` (positive net cost, can be 0 after reversals) and `platformNet` (= net commission − subsidy, may be negative), shown in admin finance; settlements still settle only `business_share`, with the per-business subsidy total reported separately. Refunds are computed on the amount actually paid (`paidTotal` base in `refundForBooking` when a coupon discount exists): a full refund (business cancellation or any 100% refund) reverses commission and share in full, reverses the subsidy entry, and **restores** the coupon to available; any retained amount (late cancel / no-show, including a 0% refund) keeps the coupon used, reverses the subsidy in full (no platform subsidy), and recomputes commission/business-share on the retained amount only. Coupons are reserved at booking creation (deposit bookings only, one per booking), consumed on successful payment, stay reserved across a failed payment attempt, and are restored if the booking is cancelled unpaid. Tests cover every money case: issuance thresholds/caps/eligibility/snapshots, discount caps incl. limit-to-commission, the 100k example, full vs partial vs zero refunds, no-show, coupon restore vs consume, settlement basis, and finance totals.

## 2026-12-28 — Profile bottom nav removed; avatar menu contents

- **D139 — No bottom navigation on the user profile page.** `/profile` is removed from the customer
  tab-path set in `CustomerLayout`, so the customer bottom bar no longer renders on the user profile
  page; this supersedes D110's "plain pill with no active tab" rendering on that page. `/profile/favorites`
  keeps the bar as the Favorites tab destination. Profile remains a header destination (D110/D117).
- **D140 — Avatar menu contents.** The signed-in avatar menu lists Profile, «موقعیت و آدرس من»
  (`/profile/location`), «نظرات من» (`/profile/reviews`), «معرفی به دوستان» (`/profile/invite`), and
  «پشتیبانی» (`/profile/support`), then a divider, then the theme switch; guests get login, the divider,
  and the theme switch. Items reuse the Profile page routes (no duplicate pages) and close the menu on
  selection. This supersedes the menu-content parts of D114-D117; the role switch stays in the header (D117).

## 2026-12-27 — Fast manual booking in the business panel

- **D141 — Manual booking is a FAB + bottom-sheet flow with no money attached.** Every business
  panel page gets a floating «ثبت نوبت» button inside `BusinessManagementLayout`, offset above both
  the bottom nav and any panel save bar (with matching bottom padding so it never covers content);
  showcase businesses and pending/suspended/rejected-for-staff states keep it hidden. The sheet
  picks one of the business's own past customers from a dropdown — locking the name/phone
  fields until the pick is cleared — or types a new walk-in (name required, phone optional),
  never both, then picks service(s), staff when the business has any (a staff session only
  ever books its own staff record), a day strip from today, and free slots from the same
  `calculateAvailability` engine as online booking — rechecked at save, so a slot taken in the
  meantime fails with `slot_unavailable` and the just-booked slot is immediately taken in the
  customer app. Manual bookings carry **no online payment, deposit or commission**: they start
  `confirmed` with zero deposit/paid totals, the full price due at the business, `commissionRate`
  0 and no payment or ledger rows (this supersedes the old dialog flow that left a pending deposit
  payment behind). Notification: a phone belonging to an app account gets the existing in-app
  `booking.created` notification only; a phone with no account always gets one mock invite SMS
  (business name, date/time, app link carrying the business referral code) — the send is not
  optional and has no switch — at most once per phone per business and rate-limited to one per
  phone per 24h. When that
  person later signs up with the same OTP-verified phone, their manual bookings link to the new
  account; linking never blocks a referral code — the REF `too_late` rule now counts only online
  bookings — and manual bookings never qualify referral rewards (the D138 online-only rule).

## 2026-12-27 — Dark canvas lightened; customer shortcut; nav-free form pages

- **D142 — Three panel refinements.** (1) The dark-theme page canvas is lightened 10% toward
  white (`--color-bg` #121214 → #2a2a2c, `--color-backdrop` #0d0e11 → #252629); surface steps
  above it are unchanged. (2) Every customer card on the customers panel gets a «ثبت نوبت» button
  that opens the manual-booking sheet with that customer already picked from the dropdown
  (fields locked, per D141) via the sheet's request event. (3) The business bottom navigation is
  hidden on the focused form pages — schedule (زمان‌بندی کسب‌وکار), services (خدمات) and staff
  (همکاران) — where it is not needed; on those pages the manual-booking FAB docks to the bottom
  corner (`bottom-fab-docked`) instead of floating above the absent nav, and still lifts above a
  mounted save bar.

## 2026-12-27 — Settlement payout requests with a required destination (D143)

- **D143 — The business requests settlement; card or IBAN is mandatory.** The «فروش پکیج» tile is
  removed from the business finance page (package-sale tracking stays an admin-side ledger fact,
  not a business stat). The settlement section now shows the eligible total and a «ثبت درخواست
  تسویه» button: submitting opens a dialog requiring a payout destination — a 16-digit card
  number (Luhn-checked) or an Iranian IBAN (IR + 24 digits, mod-97-checked) — and snapshots the
  eligible total into a `pending` `SettlementRequest`. Only one pending request per business;
  a second submit fails with `settlement:request_pending`, an invalid destination with
  `settlement:invalid_destination`, and an empty eligible total with
  `settlement:nothing_to_settle` (all revalidated server-side in the mock, UI mirrors the same
  rules via `lib/payoutAccount`). The business sees the request as «در انتظار بررسی» with the
  destination masked to its last four digits; the admin settlements screen shows the full
  destination from the same record. When an admin records the external payment the request
  flips to `fulfilled` (linked to the settlement id); reversing that settlement reopens it.

## 2026-12-27 — Founding-business places: atomic, permanent, per category (D144)

- **D144 — Founding is a ranked, permanent per-category place assigned at approval.** The first
  `foundingLimitPerCategory` (default 100) businesses **approved** in each category become
  founding businesses, ordered by `approvedAt` (legacy records fall back to `createdAt`, then id);
  pending/rejected businesses never consume a place. Assignment happens in one synchronous
  store transaction in the mock (the API must do the same atomically) and is permanent: the
  record freezes category and rank, category edits/suspension/deactivation never free the place
  or grant a second one, and lowering the limit or disabling the program never removes existing
  founders (it only stops new assignments, including backfill, which runs only while enabled).
  Existing approved businesses backfill in approval order. Admin sees used/remaining per
  category plus a founder filter (`foundingRank` exists only on admin projections — never in
  customer payloads); the owner dashboard shows a one-time congratulation card that collapses
  to a dismissible rank badge. No benefits attach yet: `isFoundingBusiness` /
  `Entitlements.foundingRank` is the single central check future perks must go through.

## 2026-12-27 — Preview package catalog mocks (D145)

- **D145 — Mock seed catalog for review.** The deliberately empty D56 catalog left the admin
  and business package pages blank, so `packageStore` now falls back to a preview tier matrix
  (پایه free/365d/maxServices 5, حرفه‌ای 490k/30d/25, ویژه 1990k/30d/100, تابستانه inactive)
  plus three preview assignments when nothing is stored. Shape rules are unchanged from D56
  (integer Toman price, durationDays, generic limits incl. the enforced `maxServices`,
  free-form feature flags, snapshots on assignment); stored admin data always wins and an
  explicitly saved empty list stays empty. These are review fixtures for tuning — final
  contents and the price/duration matrix remain OQ-17.

## 2026-12-27 — Manual bookings appear in statistics only (D146)

- **D146 — Manual revenue is stats-only, never settleable.** Amends D141's "no ledger" rule:
  creating a manual booking now appends one settled `manual_booking` ledger entry for the full
  price (`totalPrice`), and cancelling the booking appends its negation, so the owner's finance
  panel shows a separated «نوبت‌های دستی» total plus clearly labelled ledger rows. The dedicated
  type keeps manual amounts out of commission, `business_share`, package/entitlement math and —
  because settlement eligibility groups only `business_share` rows — out of the withdrawable app
  balance permanently. Dashboard income remains settled business share only.

## 2026-12-29 — B0 backend defaults (D147)

- **D147 — B0 documentation defaults that do not change money or privacy rules.** The frontend
  `src/services/*/api.ts` clients are the path/payload source of truth; `data-model.md` remains the
  entity/privacy source and its abbreviated path list is incomplete. API paths keep the `/api` prefix.
  B1 adds one HTTP client with `VITE_API_BASE_URL` (default same-origin `/api`), cookie/Bearer auth
  per `backend-rules.md`, and `{ error: { code, message } }` mapping onto the current mock code
  strings, including `auth: invalid_otp`. The server ignores client `role` (except onboarding
  `customer`|`business`), `cancelledBy`/`by`, prices, deposits, discounts and `customerId`.
  Onboarding phone must match the verified OTP. IDs stay `text`. API dates stay ISO 8601 with a
  Tehran offset; the DB stores UTC `timestamptz`. OTP TTL is 2 minutes. Gateway amounts use
  1 Toman = 10 Rial. Business documents are private uploads, not data URLs. Card/IBAN destinations
  are encrypted at rest and never logged. Customer inbox APIs land in B6. These defaults do not
  approve a gateway, a late-payment refund, pagination breakage, or real package charges (B0-Q1…Q5).

## 2026-12-29 — Owner answers for B0 payment and list questions (D148)

- **D148 — Zarinpal, late-payment refund, list payloads, package assignment.** The payment gateway
  is Zarinpal. Server-side verify only; 1 Toman = 10 Rial. Dev and tests use a local simulator, never
  the live gateway. If payment succeeds after the hold expired, do not confirm the booking and refund
  the amount actually paid in full. Through B6, list endpoints keep the current full-array payloads
  except discovery, which already paginates; add pagination later when a list is too large. Package
  sales stay admin assignment without a real charge until OQ-17 and a live gateway exist.

## 2026-12-29 — B1 foundation dependencies (D149)

- **D149 — B1 packages.** NestJS is the HTTP server required by `backend-rules.md`. Prisma 6 is the
  versioned migration layer (pinned; Prisma 7+ needs a different config). `ioredis` talks to Redis.
  `tsx` runs the TypeScript server in dev. Nest `useSecurityHeaders()` replaces a separate helmet
  package. Vitest and Supertest run the health integration tests. These exist only for the `server/`
  foundation.

## 2026-12-29 — Pay redirect contract (D150)

- **D150 — B5 pay returns a gateway URL; the server verifies.** Closed B0-Q2. In B5,
  `POST /bookings/:id/pay` returns `{ payment, booking, redirectUrl }` pointing at Zarinpal or the
  local Dev simulator. The gateway callback hits the server, which verifies with the gateway and
  then redirects to the web app, or to an Android deep link. The client never trusts redirect query
  params and reads payment status from the server (`GET /bookings/:id/payment`). A pending payment
  with no callback is still re-checked by the server. Mock `pay` stays until B5.

## 2026-12-29 — Reserved spinner loading asset (D151)

- **D151 — Spinner loading uses `src/assets/loader.svg`; Skeleton stays for content placeholders.**
  Whenever the UI needs a loading spinner (not a skeleton), use `src/assets/loader.svg`. Do not
  replace current loading UI until a later task asks. Page/list loading keeps `Skeleton`.

## 2026-12-30 — Integration branch and phase branches (D152)

- **D152 — `stage` is the integration branch; `master` stays untouched.** After B1 approval,
  `stage` was created from `backend/b1-foundation` and pushed. Each later backend phase gets its
  own branch from `stage` and merges into `stage` only after the owner approves that phase.
  `master` is not updated unless the owner asks.

## 2026-12-30 — B2 auth, sessions, and profile (D153)

- **D153 — B2 session transport and identity.** Web login uses an HttpOnly `sid` cookie plus a
  readable `csrf` cookie and `x-csrf-token`. Android (`x-client-platform: android`) receives a
  Bearer token stored with `@aparajita/capacitor-secure-storage`. Phone and role come from the
  server session, never from a client identity field. Dev and tests use `FakeSmsSender` and
  `DEV_FIXED_OTP=1234`; production requires `KAVENEGAR_API_KEY` and Verify Lookup. User
  `city_id` / `neighborhood_id` / `business_id` stay text without FKs until B3. Logout-all and
  admin audit logs stay later work. `@node-rs/argon2` hashes passwords. These choices do not
  approve real SMS delivery, store packaging, or device verification.

## 2026-12-30 — B2 auth hardening (D159)

- **D159 — Production web and API are same-origin; B2 fails closed.** The production web app and
  API share one origin (`/api` behind a reverse proxy). Session and CSRF cookies use
  `SameSite=Lax` (and `Secure` in production). `TRUST_PROXY` is a hop count, never `true`, so
  rate limits use the real client IP. The server refuses to start unless `NODE_ENV` is exactly
  `development`, `test`, or `production`. Test users
  are seeded only when `SEED_DEV_USERS=1`. Production has no default `SESSION_SECRET` or
  localhost CORS origins. CSRF is one shared middleware and is skipped only when the request
  has no `sid` cookie. Login and `currentPassword` counters increment atomically before
  verification; success resets the phone/user counter and decrements the IP counter. A verified-phone guest session lasts 15 minutes. Changing the
  password revokes every other session. A new OTP invalidates earlier unused codes; each verify
  increments the attempt counter before the code is compared. `PATCH /me` validates type and
  length: name 80, city/neighborhood id 64, address 500, avatar 200000, lat/lng finite and in range.

## 2026-12-30 — B3a review fixes (D161)

- **D161 — B3a review: public distance, bounded lists, reference seed, Persian search, import CLI.**
  Booking-mode public distance and distance sort use the approximate neighborhood point, never exact
  coordinates. `/home` nearby is capped at 15. Discovery clients always send a page limit and never
  loop all pages. Production runs an idempotent reference seed of the current mock provinces, cities,
  neighborhoods and categories; demo businesses stay behind `SEED_DEV_USERS=1`. Search normalizes
  Yeh/Kaf, ZWNJ and digits on stored and query text, with a `search_text` column and `pg_trgm` index.
  Public business detail omits `ownerId`, `status` and `referralCode`; privileged viewers still receive
  them. Neighborhood is required only when the selected city has active neighborhoods. ADM-3a CLI
  imports JSON/XLSX with dry-run, row errors, all-or-nothing apply, and no deletes. Until the owner
  provides files, nationwide Iranian locations are not invented. `exceljs` reads/writes XLSX templates.
  ADM-3b admin upload stays in B3b.

## 2026-12-30 — B3a catalog reads (D160)

- **D160 — B3a is the catalog read side.** `backend/b3a-catalog` adds locations, categories,
  businesses, services, discovery and home. Discovery, business, category and service lists
  paginate (default 15, max 50). Location lists stay full arrays so the current clients keep
  working (D148). Home nearby stays the `HomeData` array, scoped to the requested city.
  `is_open` and `is_verified` are stored until B4 schedules and B6 reviews. Public payloads
  use explicit fields and D63/D69 privacy. Unapproved businesses stay hidden. Favorites and
  unread notifications stay false until B6. Confirmed-booking contact waits for B4. The
  mock-only `mock-${cityId}-NN` pagination cohort is not stored. Catalog seed runs with
  `SEED_DEV_USERS=1`. Public `GET /businesses/:id/reviews` returns an empty list until B6
  so the business page can open. No cache. Writes, approval and uploads stay in B3b.

## 2026-12-30 — Object storage for uploads (D162)

- **D162 — S3-compatible object storage; implement in B3b, not before.** Images and documents live
  in S3-compatible object storage behind one small `ObjectStorage` interface (same pattern as
  `SmsSender`). Endpoint, keys and bucket names come from env so the provider can be swapped.
  MinIO community edition is archived and unmaintained (GitHub `minio/minio` archived 2026-04-25);
  do not use it. Local-dev server: **SeaweedFS** (Apache-2.0, maintained, S3 gateway,
  presigned URLs, bucket policies) in Compose, bound to localhost — owner approved 2026-12-30.
  Production provider is deferred until near deploy (OQ-26); do not pick one in B3b. Two buckets: public for logos, covers, gallery, avatars
  and category images; private for business licenses and receipts, served only after a permission
  check with GET signed URLs that expire in 5 minutes. The DB stores object keys, never data URLs
  or full URLs; avatars move off data URLs. API responses may assemble a public URL or a signed
  URL from the key. The server checks real file type and size (images: JPEG/PNG/WebP; logos 2 MB
  in and longest edge 256, matching the current client; avatars 5 MB in and longest edge 256;
  gallery/covers/category images 5 MB in and longest edge 1280; all images re-encoded with EXIF
  stripped; documents: PDF/JPEG/PNG, 5 MB, keep bytes after type check). Random object names. After the DB write of the new key
  commits, delete the replaced object; a failed delete retries and does not roll back the new
  write. B7 backups include object storage with a tested restore. Tests use a fake store. `@aws-sdk/client-s3`
  (and the presigner) is the client; reason: one S3 API for every compatible provider.

## 2026-12-30 — B3a seed is create-only; location coordinates (D163)

- **D163 — Reference seed never updates; public approximate point uses location coordinates.**
  Production reference seed creates missing provinces, cities, neighborhoods and categories only.
  It never overwrites imported or admin-edited names or active flags, and it reads
  `server/reference/*.json`, not frontend mock JSON. Cities and neighborhoods may store optional
  `lat`/`lng`. The public approximate point uses neighborhood coordinates, otherwise city
  coordinates; a city without coordinates still lists and simply has no public map point.
  Import templates document a filled example row. Nationwide Iranian coordinates are not invented.

## 2026-12-31 — B3b-1 follow-up: category review and audit (D165)

- **D165 — Approved category changes wait for admin review.** When an approved business owner
  changes category, the server writes a pending change request and leaves public name, category
  and status unchanged. Admin approve applies the new category; reject requires a reason and
  keeps the old category. A newer request replaces the pending one. The owner sees pending or
  rejected state on the manage payload. Other field edits, including name, keep approved status
  and append `audit_log`. Admins are notified through the central event path (event, template,
  recipients) stored in `notifications` and shown in the admin panel with unread count and
  approve/reject actions. Push delivery stays B6; later phases reuse this store rather than a
  second notification system. Category review, audit rows and notification rows commit in the
  same transaction as the triggering write. Unapproved businesses still change category
  immediately. Admin category edits apply immediately with an audit row. Saving the current public
  category while a request is pending cancels that request. Technical service caps are duration
  1–1440 minutes and price 0–1_000_000_000 Toman; these are write bounds, not package limits.
  `serviceCount` and `search_text` count only active services. Concurrent duplicate owner
  registration returns 409 `business:already_exists`. Approve/reject claim the request
  inside the transaction only while it is still pending; otherwise they return 409
  `admin:category_change_not_pending`. (Owner request 2026-12-31;
  D77 still holds for non-category fields.)

## 2026-12-31 — Prisma CLI reads the repo-root `.env` (D166)

- **D166 — Prisma CLI loads the same repo-root `.env` as the API.** `server/prisma.config.ts`
  fills missing process env from that file; real environment variables still win. Local setup
  does not need a second `server/.env`. Run steps are in the root `README.md`.

## 2026-12-31 — B3b-1 catalog writes (D164)

- **D164 — B3b-1 is catalog writes without uploads or ADM-3b.** `backend/b3b1-business` adds
  owner registration/edit, service create/update/disable, and admin approve/reject/suspend.
  Owner and role come from the session; `status`, `ownerId`, `rating`, `reviewCount` and
  `referralCode` are ignored on owner writes. File fields (`logoUrl`, `gallery`, `documents`,
  service `imageUrl`) are accepted and ignored until B3b-2; data URLs are never stored.
  `businessDocumentRequired` stays an admin policy (seed off); with no upload path, create
  and resubmit fail with `business:document_required` when it is on. Services are disabled,
  not deleted. Search text and map points refresh in the same write transaction. Admin
  actions require a fully authenticated admin and append `audit_log`. Founding assignment
  (D144) and status notifications stay later. Admin business list needs read-only users,
  categories, locations, policy, empty bookings and empty finance so the current screen loads.
  Admin create-business stays later. Mock mode is unchanged.

## 2026-12-30 — Restored local UI work (D154–D158)

- **D154 — Manage `QuickAccessCard` is glass and 3D, without extra face gradients.** The previous
  diagonal fill, accent inner glow and corner radials read as cartoonish. Cards now use a single
  translucent glass face, a glass icon well, and layered edge shadows. The chevron has no circle
  background and sits on the hint row at the physical left, aligned with the subtitle, so titles
  and hints are not truncated.
- **D155 — Bottom nav is borderless glass with a separate fade; the active orb and booking FAB are slightly 3D.** The shared `BottomNav` (customer, owner, staff) drops the SVG border and drop shadow. The bar uses a translucent glass gradient, a notch-following top sheen and bottom shade, and 8px backdrop blur. A 14px `nav-fade` layer under the bar is short enough that the glass remains visible and replaces the old blur halo. The active orb gradient leans toward `primary` instead of orange, with inset highlight depth. The manage «ثبت نوبت» FAB uses `bg-gradient-button-primary` and `button-3d`.
- **D156 — Staff home drops the schedule shortcut and the owner header title.** The staff dashboard no longer shows the «زمان‌بندی» quick-access card; schedule stays on the staff bottom nav. The staff home header uses the business name instead of «مدیریت کسب‌وکار».
- **D157 — Light-mode nav sheen fades through clear white, not black transparent.** SVG and CSS `transparent` interpolates as black, which made the light glass bar look suddenly dark at the top. Light `--nav-glass-clear` is `rgba(255,255,255,0)` and the 14px light `nav-fade` ends on the page background at 0 alpha. Dark-mode nav tokens and fade stay unchanged.
- **D158 — My appointments date and category filters sit in one row; the exact-day calendar opens as a centred modal.** Each field is `flex-1 min-w-0` so a selected Jalali date truncates on 360px. `DatePicker presentation="modal"` keeps the month grid inside the existing centred `Dialog` instead of a 20rem popover that would overflow the half-width trigger.

## Earlier (Stage 1–2, before this document existed)

The two unnumbered Stage 1–2 notes that stood here were moved to `docs/archive/decisions-superseded.md` on 2026-12-28 (the first is superseded by D107; the trade-offs pointer to design-system.md §10 is preserved there).
