# Archived: backlog Stage 2 admin checklist (G1-G6)

> Moved here on 2026-12-28 during the Phase 2 documentation cleanup (one commit, revertible).
> Agents do not read `docs/archive/` unless asked. Content below is verbatim unless a note says otherwise.

Verification note (2026-12-28): G4 acceptance was verified in code before archiving -
AdminReviews hides/restores with a required reason (enforced in UI and admin service) and hidden
reviews are filtered from public business pages (services/reviews/mock.ts); AdminNotifications has
event templates with recipients, a full history table (recipient/title/kind/date/read state), and
announcement sending to all active customers or one user; AdminHomeBanner edits discountPercent/
subtitle/imageUrl/active on the same record the customer Home reads (services/home/mock.ts), which
hides the promotion when inactive. All Stage-2 groups are built in mock scope; browser re-acceptance
remains backlog P0.2.

---

## Stage 2 — Admin panel completion (page checklist)

Every admin page must run on the stage-1 shared system (DataTable, Drawer,
form system, dialogs, toasts) — old-style inline-edit screens are rebuilt,
not kept. No placeholders. Records with history are deactivated, never
deleted; the ledger is append-only. Work proceeds in groups; each group is
committed and pushed before the next starts. Final report: pass/fail per
page with a screenshot of every page.

### G1 — Users & Bookings
- [x] **Users** (`/admin/users`): searchable/filterable table (role, status,
  city); add user (name, phone, role, city, business link); edit from a
  drawer form; block/unblock (deactivate, never delete); detail drawer with
  the user's bookings, reviews, favorites and linked business.
- [x] **Bookings** (`/admin/bookings`): all columns (code, business,
  customer, service, staff, date/time, deposit, paid, balance, status);
  filters (status, business, date range); detail drawer; edit time/staff/
  customer under the existing slot-availability rules; status changes only
  via the existing transition rules; **no admin-created bookings**.

### G2 — Finance & Settings
- [x] **Finance** (`/admin/finance`): summary cards (online payments,
  package sales, commission, refunds, business share); payments ledger;
  commission ledger; per-business shares; refunds list; settlements
  (record + reverse with reason, ledger rows never mutated); monthly
  report grouped from the same ledger entries. Period filter (this month /
  all / custom range via URL params).
- [x] **Settings** (`/admin/settings`): cancellation window + refund
  percents, deposit min/max (percent and fixed), default commission rate,
  slot-hold minutes, business-document requirement switch — on the shared
  form system with validation.

### G3 — Packages, Campaigns, Locations
- [x] **Packages** (`/admin/packages`): definitions table (name, price,
  duration, limits, features, active) with create/edit drawer; business
  subscriptions/assignments table (business, package, status, expiry);
  assign flow with idempotency key kept.
- [x] **Campaigns** (`/admin/campaigns`): capacity limit, used/remaining
  counts, active switch, redemption recording for eligible customers;
  limit-below-used rejected.
- [x] **Locations** (`/admin/locations`): provinces / cities /
  neighborhoods with parents, add + edit (name, parent, active) on the
  shared system; deactivation instead of deletion.

### G4 — Reviews, Notifications, Home banner
- [ ] **Reviews** (`/admin/reviews`): all reviews (customer, business,
  rating, text, date); hide with a required reason / restore; hidden
  reviews disappear from public business pages.
- [ ] **Notifications** (`/admin/notifications`): event/template list with
  recipients per event; full history table (recipient, title, kind, date,
  read state); send an in-app announcement (title + body, to all customers
  or one user).
- [ ] **Home banner** (`/admin/home-banner`): discount percent, subtitle,
  image, active flag; the customer Home promo banner reads the same record
  and hides when inactive.

### G5 — Admins, roles & activity
- [x] **Admins & roles** (`/admin/admins`): admin accounts with role preset
  (super admin / operations / finance / content / viewer) or a custom
  per-section none/view/edit matrix; permissions enforced in services
  (reads need view, writes need edit); the last active super admin cannot
  be disabled or demoted; nav hides `none` sections.
- [x] **Activity log** (`/admin/activity`): read-only table (actor,
  timestamp, section, action, subject) from the same activity records the
  write paths append; filters by section/actor; no edit affordances.

### G6 — Verify already-built pages & routing cleanup
- [x] Content pages, Support & FAQ, Feedback + categories, App versions,
  Categories, Businesses, Overview: confirmed on the shared system, no
  old-style leftovers; placeholder routing removed from `AdminScreen`;
  every nav item lands on a real page. Verified with the 1440×900
  screenshot pass (`screenshots/admin/`, harness `shots/shoot-admin.mjs`);
  see D127.

### Done previously (stage 1, merged into these groups' builds)
- Businesses (`/admin/businesses`), Overview (`/admin`), Categories
  (`/admin/categories`), Content (`/admin/content/:slug`), Support
  (`/admin/support`), Feedback (`/admin/feedback`,
  `/admin/feedback-categories`), App versions (`/admin/app-versions`) —
  already on the shared system; G6 re-verifies them with screenshots.
