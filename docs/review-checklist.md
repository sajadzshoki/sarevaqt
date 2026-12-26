# Front-end review checklist

Date: 2026-12-24; handoff audit: 2026-12-24

> This is a review guide, not a claim that every item passed. Current gate results and open work are in
> `docs/handoff.md` and `docs/backlog.md`; older browser markers/counts below are historical.

Scope: the approved front-end, mock workflows, and Phase 7 local notification/Android-readiness work.
The backend API contract and backend server were **not started**. Use this checklist for the whole
front-end review; a checked automated test is evidence for that specific case, not a substitute for
reviewing the surrounding flow.

## How to run and reset the review

1. From the repository root, run `npm run dev` for the mock front-end. No backend is required for
   the mock flows below.
2. Open the reduced developer drawer with **«باز کردن کنترل پیش‌نمایش»**. The current drawer provides
   role/test-user switching, theme and release store/version simulation only. It does not provide route
   navigation, scenario controls or booking/notification/payment simulations. The panel and UI gallery
   are development tools, not production screens.
3. Use a fresh browser context or clear the site's local storage between independent role reviews.
   Mock writes are local to that browser. Do not use the API/production build to review mock credentials.
4. For each item below, check the route, the role/account, the visible action, persistence after
   reload, and the loading/empty/error/retry state where applicable.

## Mock test accounts

| Role | Phone | Authentication | Useful identity / business |
|---|---|---|---|
| Guest / new user | Any valid, unused mock phone, e.g. `09121234567` | OTP `1234` | Post-OTP customer details; business registration is separate |
| Customer | `09120000001` | OTP `1234` | `customer-ali`, Tehran |
| Business owner | `09120000002` | OTP `1234` | `owner-aria`, business `aria-beauty` |
| Staff | `09120000003` | OTP `1234` | `staff-aria`; assigned staff record `staff-ali`, business `aria-beauty` |
| Admin | `09120000004` | Password `admin-test` **and** OTP `1234` | `admin-1`; dedicated admin authentication required |

**Mock only:** mock auth returns the OTP as `demoCode`; the admin login and some settings surfaces
display it, while this checklist documents the customer test code. These are not API/production
credentials and must not be added to the backend.

## A. Shared, authentication, and first entry

- [ ] **Login — `/auth/login`** — reach directly or through a protected action/notification. Use the
  customer account. Check phone validation, the redesigned login buttons, Back behavior, OTP request,
  and return-to-booking/profile navigation.
- [ ] **OTP — `/auth/otp`** — reach after requesting a login code. Use `1234`. Check four separate
  boxes, auto-advance, Backspace, paste, SMS/autofill behavior where the browser supports it, invalid
  and expired codes, and the meaningful confirm button.
- [ ] **Post-OTP customer details — `/auth/role`** — reach after a new customer's OTP. Check the optional
  name and city step, save/cancel behavior and return target. This is not a customer/business role picker;
  owner registration starts separately from Profile → Register a business (D85/D86).
- [ ] **Post-login city gate** — use a signed-in session with `citySelected` false and open a non-auth,
  non-admin page. Check city save/dismiss/persistence and that later changes are only in Profile → Location.
  Guests default to Tehran and are not asked for name/city.
- [ ] **Admin login — `/admin/login`** — reach directly or through `/admin`. Use the admin account and
  both factors. Check that password-only and ordinary customer OTP do not grant admin access, and that
  mock credentials are visible only in mock mode.
- [ ] **Developer tools — dev panel and `/dev/ui`** — open from a mock screen. Check the reduced role/user,
  theme and release-simulation controls and the mock UI gallery. API-family artifact removal has not been
  rerun for this handoff; verify it before a production release.

## B. Customer and guest screens

### Home and discovery

- [ ] **Home — `/`** — reach from the customer bottom navigation or after login. Use `customer-ali` and
  also review as a guest. Check the logo/header and role switch, categories, search, promotion, dynamic
  “best in category” rows, recently viewed, recently booked, nearby businesses, and all empty states.
  Home search, category tiles, nearby “view all,” and the promotion action must open the existing Search
  or Offers destination with the selected city scope.
- [ ] **Recently viewed/booked** — open a business from Home, return Home, and create/use an own booking.
  Check account isolation, ordering, and that no section appears without supporting data. Recent views
  store only business IDs/timestamps; recent bookings come only from the customer's own `listMine` data.
- [ ] **Nearest businesses on a map** — on Home, click **«نمایش روی نقشه»**. Check that there is no
  geolocation request before that action, then allow, deny, and use an unsupported-browser simulation.
  Check graceful empty/error/retry states and business navigation. The map is provider-free and uses
  approximate neighborhood positions; it is not a real tile/routing map.
- [ ] **Public location/contact privacy** — inspect Home, Search, discovery cards, and the map as a guest
  and as a customer without a confirmed/completed booking. Booking-mode businesses must not expose exact
  `lat`/`lng`, `mapPin`, exact address, or phone; only the public neighborhood projection and deterministic
  approximate map position are allowed. Showcase behavior remains separate. Confirm the same rule in the
  API client with an unscoped payload; real server enforcement remains open.

### Search, business, and booking

- [ ] **Search — `/search`** — reach from bottom navigation, Home search, a category, or nearby
  “view all.” Check query, neighborhood, category, mode, rating, reviews, open, amenities, distance sort,
  removable chips, clear-all, URL persistence, city scope, and empty/loading/error states. `verified`
  remains a legacy service/URL compatibility field, not a current filter-sheet control.
- [ ] **Business detail — `/business/:id`** — use a card/map result such as `/business/aria-beauty` or a
  showcase result such as `/business/sport-life`. Check gallery swipe/dots, services, reviews, info,
  favorites, contact/location visibility, and booking versus showcase presentation. Only businesses with
  a detail route should navigate.
- [ ] **Booking flow** — from a booking-mode business, choose one service or **«رزرو نوبت»**. Check
  multi-service selection, aggregate duration/price/deposit, Jalali day strip, staff capability, closed/
  full/past slots, full-screen sheet and safe-area actions. As a guest, complete login and verify that the
  draft returns to the same business/slot; as `customer-ali`, complete payment/no-deposit confirmation.
  Check immutable service, policy, commission, and money snapshots.
- [ ] **Appointments — `/appointments`** — reach from bottom navigation or Profile. As `customer-ali`,
  check own-only bookings, business links, status, balance/refund display, deposit payment success/failure,
  cancellation confirmation, completed-booking review, and my-reviews navigation. Check empty/error/retry.

### Profile and account screens

- [ ] **Profile — `/profile`** — reach from bottom navigation. As the customer, check activity counts,
  name editing, avatar upload/preview/fallback, account links, owner/staff workspace switch where
  applicable, and logout.
- [ ] **Notifications — `/profile/notifications`** — reach from the bell or Profile. Create booking and
  status events through the mock booking flows (the reduced dev drawer has no notification simulation
  buttons). Check recipient scoping (customer, owner, assigned staff only), read/unread, mark-all-read,
  unread indicators in Home/Profile/shared bell, and no contact or exact-location payload. Real push is not included.
- [ ] **Support — `/profile/support`** — reach from Profile → App. Check the admin-managed phone and FAQ,
  loading/error/empty states, and that mock edits appear for the customer; a real support channel is still open.
- [ ] **Favorites — `/profile/favorites`** — reach from Profile/bottom navigation. Check favorite and
  unfavorite actions, booking/showcase filter, empty filtered state, and business navigation.
- [ ] **My reviews — `/profile/reviews`** — reach from Profile or Appointments. Check own reviews, source
  labels (booking/manual customer), ratings/text, business links, and empty state.
- [ ] **My offers — `/profile/offers`** — reach from Profile or the Home promotion. As the customer, check
  eligibility, remaining/used counts, redemption, limits, inactive/empty/error states, and retry.
- [ ] **Location — `/profile/location`** — reach from Profile. Check city/neighborhood/address/geolocation
  editing, optional permission fallback, validation, persistence, and the selected-city effect on discovery.
- [ ] **Settings — `/settings`** — reach from Profile. Check light/dark theme, password setup/confirmation
  and validation, existing-password state, and logout/return behavior.

## C. Business owner screens and flows

Use `owner-aria` (`09120000002`) and business `aria-beauty`; use the role switch or Profile workspace
link to reach the panel.

- [ ] **Owner dashboard — `/business`** — check business/income cards, today's counts, latest appointments,
  quick links, package promotion, empty states, and the owner-only navigation.
- [ ] **Create business — `/business/new`** — reach when an owner has no business or from owner onboarding.
  Check a real new business record, name/category/address/phone/mode, required active province → city →
  neighborhood, map pin/coordinates, validation, save, and subsequent ownership. Do not expect the seeded
  salon to be assigned automatically.
- [ ] **Business settings/location/mode — `/business/:id/manage/settings`** — edit name, category, address,
  phone, booking horizon, complete location and map pin, and booking/showcase mode. Check validation,
  save persistence, mode guards, and owner-only access.
- [ ] **Services — `/business/:id/manage/services`** — create/edit/deactivate services; check duration,
  price, payment mode, percent/fixed deposit, admin limits, capabilities, empty state, and nested error
  retry. Existing booking snapshots must not change.
- [ ] **Schedule — `/business/:id/manage/schedule`** — edit weekdays/start/end/staff/active rules and use
  the distinct quick-entry form for several weekdays and times. Check overlap/capability validation,
  persistence, empty state, and showcase hiding.
- [ ] **Staff — `/business/:id/manage/staff`** — create/edit/deactivate staff, assign user ID and service
  capabilities. Check empty state, validation, and that staff remain own-bookings-only.
- [ ] **Appointments/manual booking — `/business/:id/manage/appointments`** — review today/all dates,
  start/complete/cancel/no-show transitions and create a phone/walk-in booking. Check overlap rules,
  customer fields, status persistence, notification events, and empty/error/retry states. This is not an
  admin-created-booking workflow.
- [ ] **Customers — `/business/:id/manage/customers`** — manually add a customer by phone/name, review the
  list, and exercise nested list error retry. Check empty state and that a manual customer can later use
  the approved review path.
- [ ] **Finance — `/business/:id/manage/finance`** — check month/all-time reporting, ledger rows, package
  sales, commission/refund reversals, nested finance retry, and read-only settlement history. Staff must
  not see this screen.
- [ ] **Packages — `/business/:id/manage/packages`** — check assignments, active/expired status, entitlement
  features/limits, empty/error states, and that final package contents remain OQ-17.

## D. Staff screens and authorization

Use `staff-aria` (`09120000003`) and the `staff-ali` assignment.

- [ ] **Staff dashboard — `/business`** — check the reduced owner/staff navigation, own appointments and
  schedule shortcuts, and absence of owner finance/staff/customer/package actions.
- [ ] **Staff appointments — `/business/aria-beauty/manage/appointments`** — check only assigned/own
  bookings, manual booking where permitted, and valid status transitions. Other staff/customer data must
  not be exposed or writable.
- [ ] **Staff schedule — `/business/aria-beauty/manage/schedule`** — check own staff schedule editing and
  that other staff/business-wide rules are read-only or unavailable as appropriate.
- [ ] **Staff service catalog — `/business/aria-beauty/manage/services`** — direct route is read-only; check
  that no service edit/deactivate controls are available.
- [ ] **Staff forbidden panels** — directly try settings, staff, customers, finance, and packages routes.
  Check the forbidden state and service-layer authorization; hiding navigation alone is not sufficient.

## E. Admin desktop screens and flows

Use `/admin/login` with `09120000004`, `admin-test`, and `1234`; then use the sidebar or direct routes.
Review both light and dark themes and the admin logout.

- [ ] **Overview — `/admin`** — check aggregate business/user/booking/revenue counts and recent bookings,
  plus empty/error/retry states.
- [ ] **Businesses — `/admin/businesses`** — edit existing business name/category/status/commission,
  cancellation policy, complete province/city/neighborhood/address/phone/map pin/coordinates, and horizon.
  Check validation and persistence; no service/money snapshot rewrite.
- [ ] **Users — `/admin/users`** — edit existing user name/phone/role/city/business/active state. Check
  duplicate-phone and role/business validation without creating bookings.
- [ ] **Locations — `/admin/locations`** — create/edit/activate provinces, cities, and neighborhoods with
  the correct parent hierarchy and empty/error states.
- [ ] **Categories — `/admin/categories`** — create/edit icon/name/active state and check discovery updates.
- [ ] **Existing bookings — `/admin/bookings`** — edit existing schedule/customer/staff/status fields.
  Check overlap/capability validation, valid transitions, original refund/no-show snapshots, and that there
  is no admin booking-creation action and no service/price/deposit snapshot mutation.
- [ ] **Finance and settlement — `/admin/finance`** — check month/all-time finance, eligible business-share
  rows, external settlement date/bank reference/note, duplicate prevention, append-only reversal, and
  owner read-only history. Ledger `settled` means accounting finality; recording a settlement must not
  rewrite payment/refund ledger statuses. Staff receive no settlement data.
- [ ] **Policy — `/admin/policy`** — edit cancellation/commission defaults and deposit limits; verify that
  changes apply only to new bookings and existing snapshots remain unchanged.
- [ ] **Campaigns — `/admin/campaigns`** — create/edit/activate campaigns, set the first-N limit, manually
  record an eligible customer redemption, and check used/remaining counts and duplicate safety.
- [ ] **Support content — `/admin/support`** — edit the mock support phone and FAQ items; verify customer
  projection and activity/persistence. Real support delivery remains external.
- [ ] **Packages — `/admin/packages`** — create/edit definitions, generic limits/feature flags, assign a
  package to a business with retry/idempotency, and check assignments/status. Final package contents and
  price/duration matrix remain OQ-17.

## F. Shared states, release readiness, and final review

- [ ] **Loading/empty/error/slow states** — use the mock scenario store/test setup or direct component
  states across Home, Search, business, appointments, owner panels, and admin tables. The reduced dev
  drawer no longer exposes a scenario control. Check skeletons/empty states and actual retry actions,
  including nested customer/finance errors.
- [ ] **Responsive/RTL/themes** — review mobile widths, safe areas, touch targets, RTL text, and light/dark
  themes without changing the separate admin desktop layout.
- [ ] **Normal browser routing** — check `/`, search, business, profile, owner, and admin deep links with
  `BrowserRouter`; back/forward and booking-sheet history should preserve context.
- [ ] **Android/WebView readiness** — check the manifest, local SVG/PNG/maskable icons, theme metadata,
  safe-area/touch polish, and the Android WebView `HashRouter` fallback. Normal browsers must remain on
  `BrowserRouter`.
- [ ] **Build/credential boundary** — before release, build API and mock artifacts; verify mock credentials
  and mock-only graphs are absent from API/production output and present intentionally only in mock output.
  Check manifest/icons in the API build. Only the mock preview build was rerun for this handoff.

## Current handoff verification (2026-12-24)

- `npx tsc --noEmit`: **PASS**.
- `npx vitest run`: **PASS — 43 test files / 168 tests**.
- `npm run build:preview`: **PASS**; `git diff --check`: **PASS**.
- `npx eslint .`: **FAIL — 536 problems (533 errors, 3 warnings)**. Changed TS/TSX files alone have
  **177 problems (176 errors, 1 warning)**; this is not a clean-lint claim.
- Fresh mock browser checks: corrected current UI script **44 captures** at 390px in both themes;
  BottomNav **26 records**, nav blur **2 themes**, static header **2 themes**, and roles **3 scenarios**.
  Fixed 112px card photos were measured on Home/Search at 360/390/470px; equivalent Favorites
  height coverage is still open.
- Historical markers `AUTH_FINAL_OK`, `HOME_FINAL_OK`, `HOME_CONTROLS_OK`, `NOTIFICATIONS_FINAL_OK`, and
  `API_PRIVACY_BROWSER_OK` belong to earlier passes. The API check used intercepted responses, not a real
  API server, and was not rerun for this handoff.

## Still unverified / deliberately deferred

- [ ] **Real backend/API contract and server enforcement** — not started, expressly deferred. In particular,
  OQ-23 server-side ownership, staff scope, booking/finance persistence, and contact/location privacy need
  a real API review.
- [ ] **Physical Android/WebView review** — actual installation, deep links, performance, safe-area behavior,
  browser geolocation prompts, and SMS autofill on a device remain unverified. No store package was built
  or published.
- [ ] **Push/FCM/service worker/store release** — not implemented in Phase 7; no push infrastructure or
  paid map provider/API key was added.
- [ ] **OQ-17 package contents and price/duration matrix; OQ-23 server enforcement; OQ-24 category
  presentation; OQ-25 literal black header color** — product decisions remain open; see
  `docs/open-questions.md` and `docs/backlog.md`.
- [ ] **Real API response review** — API client projection was browser-tested with mocked responses; actual
  API server payloads and authorization were not available or tested.
- [ ] **Favorites equal-height measurement** — the 44-capture run covers the Favorites grid, but does not
  establish the same 112px photo-height measurement as Home/Search at 360/390/470px.
- [ ] **Full ESLint cleanup and permanent browser acceptance** — current lint is red and the original
  UI-polish capture has a stale hero selector; use the corrected current check or recreate equivalent coverage.

End of checklist. Stop here for the user's whole-front-end review; do not start the backend.
