# Booking rules

Statuses and transitions, slot calculation, overlaps, staff, payment, cancellation, commission.
Policies, limits and percentages are **admin-editable data, never constants in code** (D26);
every booking stores the cancellation policy and commission rate it was created under (D27).
Anything marked **TBD/proposed** lives in [open-questions.md](open-questions.md).

## Statuses and transitions

```
                 payment (if required, D5)
checkout ───────────────────────────────────► confirmed ──► in_progress ──► completed
   │                                            │               │
   │ payment failed → retry (dev panel can      ├───────────────┤
   │ simulate failure)                          ▼               ▼
   └── (payment mode "none": straight to)    cancelled        no_show
```

| From | To | Who | Notes |
|---|---|---|---|
| (new) | `confirmed` | system | immediately when the service has no online payment; after successful deposit payment (CUS-15, D5). No business approval step. |
| `confirmed` | `in_progress` | business, staff (own) | service started (BIZ-12/13) |
| `in_progress` | `completed` | business, staff (own) | service finished; unlocks the review (CUS-19) |
| `confirmed`, `in_progress` | `cancelled` | customer (own), business, staff (own) | refunds per the cancellation policy below (CUS-20, D22) |
| `confirmed` | `no_show` | business, staff (own) | customer did not arrive after the free window; refund per no-show percent (D47) |
| `completed`, `no_show` | — | — | terminal; booking-mode review allowed once from `completed`; manually added customers use BIZ-20 |

All transitions go through `PATCH /bookings/:id/status`; the client never fakes a transition the
API would reject. `completed` is required by the "today" stats; `no_show` exists because the
cancellation policy has a no-show refund percent.

Business or own staff may mark `no_show` manually only when `serverTime` is after the booking's
free cancellation window. The existing refund rule defines that window as the final
`freeWindowHours` before `startsAt`, so its end boundary is `startsAt`; the transition is allowed
strictly after that instant, not at the instant itself. It is terminal and calls the same
aggregate-deposit refund policy as other no-show handling (D47). Staff can act only on their own
bookings (D46).

## Reviews

- Booking-mode reviews retain the completed-booking rule: one review from a `completed` booking
  (CUS-19).
- A business can manually add a customer by phone (BIZ-20). That customer can review the business
  without a booking using `source: manual_customer`; this is the showcase review path (D30).
- The Phase 3 profile screen lists the signed-in customer's reviews. Phase 5(b) adds the owner/admin
  customer-management routes; the no-booking `manual_customer` review path remains the showcase path.

## Business mode (BIZ-16..20, CUS-21)

- `booking` uses the existing booking, slot, payment, cancellation and commission rules.
- `showcase` is presentation only: no booking button, slot calculation, booking creation, payment or
  deposit flow, booking finance, or commission. The page shows call and directions instead; services
  are an optional catalog with optional prices. The business panel hides schedule, appointments,
  booking finance and deposit settings.
- Customers can search, bookmark and review showcase businesses, and lists expose online-booking
  status with a filter. For review eligibility, a business can manually add a customer by phone
  (BIZ-20); that customer can then review with `source: manual_customer` and no booking. Phase 5(b)
  implements the manual customer-management routes; the Phase 3 profile list remains read-only.
- Showcase has no commission and is free for now; package limits may apply later. Booking-mode
  commission and package rules remain unchanged.
- Switching to booking requires at least one **active** service with `durationMinutes > 0` and at
  least one **active, valid** schedule rule (`startMinute < endMinute`). No additional price or
  payment configuration requirement is added by this rule.
- Switching to showcase is blocked while a future booking exists. A future booking is `confirmed` or
  `in_progress` with `endsAt` after `serverTime`, including manual bookings; `cancelled` and `no_show`
  are excluded (D31).
- Showcase requires `phone` for the call action. Directions use `mapPin` when present, otherwise
  `addressText`; hide the directions button only when both are missing (D31).

## Customer booking flow

- The customer booking UI is a modal `BottomSheet` on `/business/:id`, never a
  `/business/:id/book` page. The business CTA opens it with no service selected; tapping a
  bookable service opens it with that service preselected (CUS-22).
- Browser/Android Back closes the sheet. If a later sheet step is open, Back reverses that one
  step first; it does not navigate away from the business page (D41).
- An unauthenticated customer can complete the sheet draft and chooses Login (or attempts to
  confirm); the app sends them to Login with a return target containing the business id and draft
  selection. After OTP/password login (and role selection for a new account), the
  customer returns to the same business, the sheet reopens with services/date/staff/slot draft
  preserved where possible, and availability is fetched again before confirmation (CUS-24).
  A stale slot is cleared rather than booked.

## Availability days and slot calculation

- Only booking-mode businesses calculate availability; showcase businesses have no slots.
- `bookingHorizonDays` is a business setting, default **30**. The strip contains today plus the
  following days up to that horizon (30 calendar days total when the value is 30; D41), using
  payload `serverTime`, not the device clock. The business panel can edit the value in Phase 5.
- The horizontal Jalali-day strip starts today and ends at the horizon. There is no standalone
  date picker. A day with no active working window is closed; a working day with no remaining
  slots is full. Both are disabled. Past times are hidden, and the first available day is
  preselected automatically. A day is considered against `serverTime` (D12).
- Inputs: business `ScheduleRule`s (per weekday, optionally per staff), the **ordered selected
  services**, their summed `durationMinutes`, the selected date, existing bookings and optional
  staff. One booking occupies one continuous interval for the whole service sequence.
- A slot is free when `[start, start + summed duration)` fits entirely inside an active working
  window and does not overlap any non-cancelled/non-no-show booking for the same resource.
- Slots before `serverTime` are not offered. Granularity = the schedule rule's start/end minutes.
  No buffer between bookings unless one is added to the schedule data later.
- `getAvailability` returns the horizon days (including closed/full state and slot counts), the
  effective selected/first-available date and its slots. The UI requests it again after login and
  whenever the service/staff/day draft changes; creation rechecks the same availability server-side.
- Slow/empty/error scenarios come from the mock layer, not from the slot logic.

## Overlaps

- The conflict resource is the **staff member** when one is selected (CUS-13); a booking with no
  staff conflicts at the **business** level.
- Overlap test: `existingStart < newEnd && newStart < existingEnd`, excluding `cancelled`.
- **Manual bookings (BIZ-14, phone or walk-in) run the exact same test** — one code path (D6).
- Two bookings may share a time only if they are for different staff.

## Staff

- Staff assignment is optional per booking; if the business has one or no staff, the picker is
  skipped (the flow stays short). When staff are offered, `Staff.serviceIds` limits the picker to
  active staff capable of **every selected service**. An omitted/empty legacy `serviceIds` means
  all of that business's services. Creation rejects a staff member who is not capable of the full
  selection (CUS-13).
- Staff role sees only own bookings and own schedule (BIZ-10b); the business owner sees all.
  Business-wide schedule rules remain visible as the upper bound of the staff schedule but are
  read-only for staff; staff can create or edit only rules assigned to their own staff record.
- Staff cannot widen slots beyond the business schedule rules. Management reads and writes enforce
  this boundary in the mock and must be enforced by the API server as well (D46/D50).

## Payment (D21/D37/D42 — per service, aggregated per booking)

Payment mode is set **per service** (BIZ-8): `none` (no online payment; pay at the business) or
`deposit` (an optional deposit, percent or fixed Toman, never above the service price). Each item
keeps its own price, duration, deposit and balance snapshot. For a multi-service booking, the
booking's `totalPrice`, `totalDurationMinutes`, `depositAmount` and `balanceDueAtBusiness` are the
sums of its items; one online payment covers the **aggregate deposit**, and the remainder is paid
at the business. A mix of no-payment and deposit services is allowed.

| Mode | Charged online at booking | Paid at the business | Confirmation |
|---|---|---|---|
| `none` | nothing for that item | the service price | immediately `confirmed` when aggregate deposit is zero |
| `deposit` | the item deposit (percent of price or fixed Toman, within admin limits ADM-9) | price minus deposit | `confirmed` after aggregate deposit payment `succeeded` |

- Deposit configuration (percent or fixed) must fall inside the admin-set limits (ADM-9), and its
  value must not exceed the service price. Every selected service is validated independently.
- `failed`/dismissed payment keeps the booking unconfirmed and retryable; the dev panel can
  simulate success/failure. Money: integer Toman everywhere. Cancellation, refunds and commission
  use the aggregate `depositAmount`, never a single item's deposit (D42).

## Cancellation and refunds (D22/D37 — admin-editable policy, ADM-7)

Policy fields (stored per platform, snapshotted onto each booking — D27):

| Field | Meaning | Seed |
|---|---|---|
| `freeWindowHours` | cancellation inside this window refunds 100% of the deposit | 6 |
| `depositRefundPercent` | % of the deposit refunded when cancelled after the free window | 0 |
| `noShowRefundPercent` | % of the deposit refunded when marked `no_show` | 0 |

Refund math (only the aggregate booking deposit is included):

- **Within the free window:** 100% of the aggregate deposit is refunded (OQ-15 resolved).
- **After the free window / no-show:** the aggregate deposit is refunded per the policy percent.
- **Cancelled by the business:** 100% of the aggregate deposit is refunded.
- Multi-service cancellation is one booking cancellation; item snapshots remain unchanged for
  reporting and commission calculations. No amount outside the aggregate deposit is included in
  a refund calculation.
- The refund amount and the retained amount are recorded in the ledger.

## Commission and revenue (D23/D24/D25 — OQ-9 resolved)

- Showcase businesses have no commission (BIZ-18); the booking-mode rules below do not apply to them.
- The platform takes a **commission percent of the aggregate booking deposit only**. No deposit ⇒
  no commission; for multiple services the base is the sum of item deposits, not each item paid
  separately.
- The rate is platform data: admin default (ADM-8) with an optional per-business override; the
  rate **used by each booking is snapshotted onto it** (D27).
- **No commission on refunded deposit:** when deposit payment succeeds, commission is recorded;
  if part of the deposit is refunded, commission is reversed proportionally — net commission =
  rate × deposit the business keeps (D48). The mock payment, cancellation and management-status
  paths append these entries to persistent local storage; the API contract returns the cancellation
  ledger and the API server must persist the same events. No provider is contacted.
- **Packages are separate and additive** (D24/D56/D59): they unlock admin-defined features via one
  central entitlement check; they do not replace commission. No package contents are seeded. The
  generic `maxServices` limit is enforced for online and manual booking creation and availability;
  a missing numeric limit is unrestricted. Final package contents and the price/duration matrix
  remain OQ-17.
- Everything lands in the **ledger** (FIN-7): online payment, commission (+ reversals), business
  share, refunds and package sales. Entries carry an accounting `pending`/`settled` status; current
  mock writers emit `settled` to mean the financial event is final. External bank settlement is a
  separate append-only record: only final, complete, positive retained `business_share` groups with
  no recorded settlement are eligible, and recording/reversing a settlement never rewrites ledger rows.
  A package purchase is a negative business ledger amount; `FinanceData.packageSales` reports its
  positive absolute total (D58).
