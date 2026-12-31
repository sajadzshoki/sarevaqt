# Backlog — remaining requests and release work

Priority order. “Done” in `handoff.md` does not imply real backend, payment, legal, store, or device
verification. Every `[ ]` or `[~]` item in `docs/launch-checklist.md` is listed below with testable
acceptance criteria; no unchecked item is silently closed.

## P0 — correctness and current verification

1. **Make ESLint clean or explicitly baseline the debt.** Done 2026-12-29: full `npx eslint .` exited 0
   with 0 problems (0 errors, 0 warnings). The 2026-12-28 result of 639 problems is historical.
2. **Keep browser acceptance current after code changes.**
   Acceptance: a fresh 390px light/dark run covers all 19 UI items, BottomNav roles/geometry, card heights
   at 360/390/470px on Home/Search **and Favorites**, and nav blur. Replace stale selectors such as the old
   hero selector; the current local `capture-current.cjs` run passed 44 captures, but it is not a permanent
   CI gate and does not establish equal Favorites photo heights.
3. **Decide the literal black header color (OQ-25).**
   Acceptance: the requested color is implemented deliberately in the light theme, the static header remains
   motionless, and computed styles are checked in both themes. Current `#15113A` is not pure black.

## P1 — product decisions, legal/account lifecycle, and external systems

4. **OQ-17 package contents.**
   Acceptance: user-approved feature/limit, price, and duration matrix; seed only after approval; entitlement,
   assignment, ledger, and expiry tests pass.
5. **OQ-23 real API contract and server enforcement.**
   Acceptance: real API payloads, ownership/staff/admin authorization, public privacy projections,
   booking/finance persistence, and atomic slot/payment checks are implemented and tested server-side.
   Client-only projection is insufficient. B1 added the server skeleton, health check, and shared HTTP
   client. B2 added auth, sessions, OTP limits and `/me`. B3a enforces public catalog privacy and
   hides unapproved businesses, uses approximate booking-mode distance, and omits unused public
   fields. B3b-1 enforces owner/admin catalog writes. Remaining domain enforcement continues in B3b-2/B4.
6. **B4 bookings must return `categoryId`.**
   The appointments category filter currently looks up category from the first 50 businesses of
   the city (`AppointmentsScreen` discovery search). Bookings in B4 must include `categoryId` so
   the filter does not depend on that capped city list.
   Acceptance: each booking payload has `categoryId`; the appointments category filter uses that
   field and still works when the booked business is outside the first 50 city results.
7. **Real payment, refund, and settlement flow.**
   Acceptance: approved gateway/provider, server-side transaction/reconciliation, deposit-only refunds,
   proportional commission reversal, official receipt/history requirements, and financial-owner review are
   complete. Mock simulations do not satisfy this.
8. **Push/FCM and notification permissions.**
   Acceptance: approved push provider, device token/permission flow, recipient scoping, delivery/retry tests,
   and privacy disclosure; local inbox alone is insufficient.
9. **Physical Android/PWA and store readiness.**
   Acceptance: real installation, deep links/back, safe areas, SMS/share/geolocation prompts, performance,
   signed package/versioning, reviewer account, store listings, and Myket/Bazaar review are verified. No
   publication is claimed now.
10. **Legal/public deployment and account-data lifecycle.**
   Acceptance: approved privacy/terms/cancellation/refund text and versioned acceptance, real support channel,
    public HTTPS URLs, account deletion/retention policy, complete profile/phone/session controls, and required
    legal/financial review. See the itemized criteria below.

### Legal and account items (L-01–L-08, A-01–A-06)

| ID | Remaining work and acceptance criterion |
|---|---|
| L-01 | Approve final privacy text covering data, purpose, retention and recipients; version it, publish it, and verify the public URL/legal review. |
| L-02 | Approve final terms of use, version and acceptance flow, publish them, and complete legal review. |
| L-03 | Create the dedicated cancellation/refund page with final text consistent with booking snapshots and admin policy; verify legal/financial review. |
| L-04 | Record registration acceptance with document version and timestamp; test persistence and auditability. |
| L-05 | Provide a real support channel in addition to the mock admin phone/FAQ; verify customer delivery and admin editing. |
| L-06 | Approve and publish final About content; verify the customer page and public URL. |
| L-07 | Approve final FAQ/help content and publication; verify the customer Support page and complete guide. |
| L-08 | Provide owner-specific commission/settlement/suspension terms and versioned acceptance; complete legal review. |
| A-01 | Verify logout/session cleanup in mock and real API flows and on a real device; no account data remains in the session. |
| A-02 | Implement account/data deletion requests with retention rules for financial/legal records; verify approval, completion and user-visible status. |
| A-03 | Complete editable personal profile fields (name/avatar/location etc.) with validation and persistence; keep phone change separate as A-05. |
| A-04 | Implement other-session management and logout-all with server authorization and device verification. |
| A-05 | Implement verified mobile-number change with session/account update and privacy checks. |
| A-06 | Show a rationale before location, camera and notification permission requests; verify allow/deny behavior on real devices. |

## P2 — remaining launch-checklist groups

### UX and accessibility (U-01–U-09)

| ID | Acceptance criterion |
|---|---|
| U-01 | Cover every route's loading, empty, error, no-result and retry states; verify nested customer/finance errors. |
| U-02 | Verify offline shell/data behavior and retry after real network loss/recovery; do not rely only on `public/sw.js`. |
| U-03 | Provide and test a dedicated 404 route and unexpected-error recovery; current wildcard Home redirect is not a 404 page. |
| U-04 | Verify Android WebView back, exit confirmation and deep links on a physical device. |
| U-05 | Verify splash, icons and install behavior on real Android/PWA devices. |
| U-06 | Finalize and version onboarding; verify post-OTP customer details, separate owner registration and city gates. |
| U-07 | Implement notification permission/settings and push preference persistence; local read state alone is insufficient. |
| U-08 | Complete device-tested touch-target, contrast and font-scaling/accessibility audit in both themes. |
| U-09 | Implement and test a server-maintenance/offline-server page. |

### Releases, feedback and sharing (V-01–V-05)

| ID | Acceptance criterion |
|---|---|
| V-01 | Verify optional/mandatory update modal behavior, including store link and real installed-version candidates. |
| V-02 | Publish and verify release notes through the real backend/store flow. |
| V-03 | Complete real feedback submission, backend persistence and admin moderation; protect internal notes. |
| V-04 | Implement and test the store rating/review request flow without violating store rules. |
| V-05 | Verify native share and deep links on a real device; web fallback alone is insufficient. |

### Admin completion (M-01–M-06)

| ID | Acceptance criterion |
|---|---|
| M-01 | Complete admin editing, publication and legal approval of legal/content pages. |
| M-02 | Complete user blocking/deletion workflows with server-side authorization, audit tests and retention handling. |
| M-03 | Implement review/photo moderation with approved, rejected and audit states. |
| M-04 | Implement remaining admin roles/section permissions and enforce them on the server, including super-admin protections. |
| M-05 | Complete usable admin activity reporting and backend persistence for all writes. |
| M-06 | Implement broadcast notifications with recipient/privacy controls, delivery tests and push integration. |

### Security and release engineering (S-01–S-08, P-01–P-09)

| ID | Acceptance criterion |
|---|---|
| S-01 | Enforce ownership, staff scope, admin authentication and public privacy projections on the real server. B2 covers session identity and `/me`; other domains remain. |
| S-02 | Done in B2 for local API: OTP send/attempt rate limits, failed-only password and IP limits, and tests. Real SMS and production review remain later. |
| S-03 | Rerun API/Myket/Bazaar artifact scans; prove no test credentials, mock graph or dev panel remain in release output. |
| S-04 | Implement automatic backups and a tested restore procedure. |
| S-05 | Deploy HTTPS and enforce server-side upload/file validation in addition to client checks. |
| S-06 | Integrate a usable crash/error reporting service and verify privacy-safe reporting. |
| S-07 | Add analytics only with an approved privacy disclosure and consent/retention rules. |
| S-08 | Secure the Android signing key and create a tested backup/recovery procedure. |
| P-01 | Create/verify real Myket and Bazaar developer accounts and ownership. |
| P-02 | Produce signed packages with stable package name and increasing version code; verify backup/key handling. |
| P-03 | Audit final Android permissions and explanations on a real device; request only required access. |
| P-04 | Complete store icons, screenshots, short/full descriptions and support information. |
| P-05 | Publish a working public privacy URL and verify it from the store listing/app. |
| P-06 | Provide a real reviewer test account with working backend OTP; mock accounts are not reviewer accounts. |
| P-07 | Review current store in-app-payment rules and integrate an approved real gateway/provider. |
| P-08 | Verify updates are offered only from the store that installed the app, on a real device. |
| P-09 | Read and record the latest official Myket/Bazaar submission rules before submission. |

### Website and financial/legal items (W-01–W-05, F-01–F-05)

| ID | Acceptance criterion |
|---|---|
| W-01 | Provision and verify the production domain and HTTPS certificate. |
| W-02 | Publish a landing page with working download links for the intended platforms/stores. |
| W-03 | Publish the legal/content pages at public URLs and verify navigation/HTTPS. |
| W-04 | Complete title/description, sitemap, robots and share-image metadata; verify deployed SEO output. |
| W-05 | Recheck favicon/PWA manifest/icons in API and store builds; only the mock preview build was rerun for this handoff. |
| F-01 | Have the responsible legal owner determine E-namad requirements before real payment integration. |
| F-02 | Integrate and test a real payment gateway, including failed-transaction tracking and reconciliation. |
| F-03 | Provide official receipts and complete backend payment history; local ledger entries are not official receipts. |
| F-04 | Complete real refund and settlement processing with financial-owner approval and audit records. |
| F-05 | Complete the tax-status and business-registration workflow with the responsible owner. |

The detailed current code/status notes remain in `docs/launch-checklist.md`; its unchecked/partial items are
not silently completed by this backlog.

## New requests (2026-12-27)

Numbered 1–13 as requested, plus 15–16 added later; the existing P0/P1 numbering above is unchanged. Implemented in mock/API-client scope on 2026-12-27 (see `progress.md`); any real server enforcement remains in the P1 items above.

1. A business can choose its main display (cover) photo.
2. Search page: the bottom nav hides smoothly on scroll down and returns on scroll up.
3. Business page reviews: a button opens a modal; rating is 5 tappable stars that fill; comment is a textarea (like we have in my reserves page for the comment modal). A user can review only once per booking (completed bookings).
4. My appointments, empty state: a button «اولین رزروت رو از سر وقت انجام بده».
5. Booking modal: full days and closed days are marked with distinct colors (with a legend), not only disabled. The first day selected by default is scrolled into view.
6. Booking summary card: the online deposit is bolder, clearer and separated from the other items; same for date and time.
7. "Pay deposit" and "view my bookings" buttons are full width.
8. The review modal on My appointments overflows the screen and is not centered. Fix it.
9. My appointments: date and category filters, and pagination using a shared Pagination component (reuse one if it exists).
10. Search page shows the total number of results.
11. Remove profile from the bottom nav and put it in the header. From the far physical left: profile, theme, notifications.
12. Add a blur halo under the bottom nav.
13. Home, new sections:

   a. «نوبت بعدی شما» (only if there is an active booking): business name, date and time, status, view details, directions.

   b. «همین امروز وقت خالی دارن!»: businesses with a free time today and that time, computed by the availability engine, leading straight to booking.

   c. «دوباره وقت بگیر!»: businesses the user has used before, with a "rebook" button.

and instead of the current "best in <category>" rows, show only two, chosen by the user's visits and bookings (e.g. mostly salon or car repair). Without history, use the first two categories in admin order.

15. My appointments: replace the status dropdown (upcoming, etc.) with tabs. Date and category filters and pagination from item 9 stay.
16. Header (replaces item 11's three separate icons and the earlier role switch in the header): keep notifications where they are, and add a single profile avatar button at the far physical left (user's photo, or the fallback avatar). Tapping it opens a menu with:

   - Go to profile
   - Role switch between customer and business/staff (a two-state switch, only for users who own or work at a business)
   - Theme switch (light/dark)

   Build the menu from a config list so more items can be added later. Profile stays removed from the bottom nav. Remove the separate theme and role controls from the header.

   Guests: the same button opens a menu with only "Log in" and the theme switch.

## New request (2026-12-29)

- **Spinner loading asset (D151).** Whenever a loading spinner is needed (not Skeleton), use
  `src/assets/loader.svg`. Do not replace current loading UI until asked.

## B6 follow-up

- **Paginate admin users and businesses.** `GET /admin/users` and `GET /admin/businesses` currently
  return full arrays. B6 should page them with the shared list contract (default/max like other
  server lists) and keep admin table search/filter working on the paged payload.

---
