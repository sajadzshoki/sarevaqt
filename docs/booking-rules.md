# Booking rules

Statuses and transitions, slot calculation, overlaps, staff, payment, cancellation, commission.
Policies, limits and percentages are **admin-editable data, never constants in code** (D26);
every booking stores the cancellation policy and commission rate it was created under (D27).
Anything marked **TBD/proposed** lives in [open-questions.md](open-questions.md). The current
implementations are mock/local frontend workflows; a real API server and transactional payment backend
are not implemented (OQ-23), so API-client behavior is not server proof.

## Statuses and transitions

```
checkout ──successful aggregate deposit payment──► confirmed ──► in_progress ──► completed
   │                         │  │                       │
   │                         │  └─► cancelled (business/own staff)
   │                         └─► no_show (business/own staff; serverTime > startsAt)
   └─► failed payment/retry or expiry releases the resource hold
confirmed ──► cancelled (customer only before startsAt; business/own staff)
in_progress ──► cancelled (business/own staff; customer cannot cancel after startsAt)
```
`cancelled`, `completed` and `no_show` are terminal. A failed deposit payment leaves the booking in
`checkout`; the current mock exposes the local payment outcome through its mock/test setup, not through
the reduced dev drawer.

| From | To | Who | Notes |
|---|---|---|---|
| (new) | `confirmed` | system | immediately when the service has no online payment; after successful deposit payment (CUS-15, D5). No business approval step. |
| `confirmed` | `in_progress` | business, staff (own) | service started (BIZ-12/13) |
| `in_progress` | `completed` | business, staff (own) | service finished; unlocks the review (CUS-19) |
| `confirmed`, `in_progress` | `cancelled` | customer (own, only before `startsAt`), business, staff (own) | refunds per the cancellation policy below (CUS-20, D22); a customer cannot cancel after the appointment starts |
| `confirmed` | `no_show` | business, staff (own) | current mock guard is `serverTime > startsAt`; refund per no-show percent (D47) |
| `cancelled`, `completed`, `no_show` | — | — | terminal; booking-mode review allowed once from `completed`; manually added customers use BIZ-20 |

The mock uses shared transition helpers. Customer cancellation calls `POST /bookings/:id/cancel`;
owner/staff management status changes call
`PATCH /businesses/:id/manage/appointments/:bookingId/status`. The API clients speak these contracts,
but the real server must enforce the same transitions and authorization. `completed` is required by
the "today" stats; `no_show` exists because the cancellation policy has a no-show refund percent.
There is no implemented `checkout → cancelled` transition in `applyBookingTransition`; failed or
expired checkout holds release their resource instead.

The **current mock guard** allows business or own staff to mark `no_show` only from `confirmed` and
only when `serverTime > startsAt` (strictly after, not at the boundary). It does not use
`freeWindowHours` for this guard; `freeWindowHours` is used by cancellation refund math. The transition
is terminal and applies `noShowRefundPercent` to the aggregate deposit (D47). Staff can act only on
their own bookings (D46). A real API server must preserve or explicitly review this behavior; it is
not verified server-side.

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
  payment configuration requirement is added by this mode-switch rule; actual booking creation still
  requires each selected service to satisfy `isBookableService`, including a price.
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
  selection. After OTP/password login and the post-OTP customer-details step where required (owner
  registration is separate), the customer returns to the same business; the sheet reopens with services/date/staff/slot draft
  preserved where possible, and availability is fetched again before confirmation (CUS-24).
  A stale slot is cleared rather than booked.

## Availability days and slot calculation

- Only booking-mode businesses calculate availability; showcase businesses have no slots.
- `bookingHorizonDays` is a business setting, default **30**. The strip contains today plus the
  following days up to that horizon (30 calendar days total when the value is 30; D41), using
  payload `serverTime`, not the device clock. The business panel can edit the value in Phase 5.
- The horizontal Jalali-day strip starts today and ends at the horizon. There is no standalone
  date picker. A day with no active working window is closed; a working day with no remaining
  slots is full. Both are disabled. Past times are hidden. With no requested in-horizon date, the
  first available day is preselected; a valid requested date is retained even when it is full/closed.
  A day is considered against `serverTime` (D12).
- Inputs: active business/staff `ScheduleRule`s, optional `ScheduleBreak`s, the **ordered selected
  services**, their summed `durationMinutes`, the selected date, existing bookings and optional
  staff. One booking occupies one continuous interval for the whole service sequence.
- A slot is free when `[start, start + summed duration)` fits entirely inside one active working
  window and does not overlap any break or booking for the same resource. Breaks must be contained
  in their working window and must not overlap one another. All intervals are half-open:
  `existingStart < newEnd && newStart < existingEnd`; a booking/break ending exactly at the new
  start, or starting exactly at the new end, does not conflict.
- For a 12:00–14:00 break and a 60-minute service, 11:00 and 14:00 are valid; 11:30 and 12:30 are
  invalid. The full summed duration must fit; it cannot be split across working blocks.
- Slots before `serverTime` are not offered. Granularity is 30-minute increments from each working
  window's start. No buffer is added unless one is explicitly represented in schedule data.
- `getAvailability` returns the horizon days (including closed/full state and slot counts), the
  effective selected/first-available date, available slots and a separate taken-time timeline for
  disabled UI cells. Breaks are not exposed as customer-selectable times. The UI requests availability
  again after login and whenever the service/staff/day draft changes; creation rechecks the same
  availability server-side.
- Slow/empty/error scenarios come from the mock layer, not from the slot logic.

## Overlaps and staff capacity

- The conflict resource is the **staff member** when one is selected (CUS-13). A legacy booking with
  no `staffId` conservatively conflicts with every staff resource as well as a business resource.
  With no staff records, capacity is one business resource; with staff records, “any staff” uses
  active members capable of every selected service, and different staff may occupy the same clock time.
  If no capable staff member exists, the slot is unavailable.
- **Manual bookings (BIZ-14, phone or walk-in) run the exact same test** — one code path (D6/D97).
- A staff member with a defined schedule uses only that schedule, including its breaks; business
  hours are a fallback, never an additional union. Staff without a defined schedule inherit the
  business hours. “Any staff” considers each active member capable of every selected service and
  assigns one free member at creation. If no capable free member exists, the slot is unavailable.
- Staff role sees only own bookings and own schedule (BIZ-10b); the business owner sees all.
  Staff can create or edit only rules assigned to their own staff record. Management reads and writes
  enforce this boundary in the mock and must be enforced by the API server as well (D46/D50/D97).

## Payment holds and atomic rechecks

- A positive deposit creates `checkout` with a resource hold for `paymentHoldMinutes`, an admin
  platform-policy field defaulting to **10 minutes**. The hold expiry is stored on the new booking;
  failed payment or expiry releases the resource. `confirmed`, `in_progress` and `completed` bookings
  remain conflicts; held `checkout` bookings remain conflicts until expiry; `cancelled`/`no_show`
  bookings do not.
- Online and manual creation call the same slot engine. Payment success excludes only the booking
  being paid, rechecks its staff resource against all other current bookings, and confirms only if
  the complete interval is still available. The API server must perform this check and payment
  transition in one transaction; mock local storage is verification scope, not a real backend.
- **Manual bookings (D141)** skip the payment lifecycle entirely: no deposit, no `checkout` hold
  and no commission or payment/ledger rows — the booking starts `confirmed` with the full price
  due at the business, while slot conflicts resolve through the same engine and the same recheck
  at save. A manual booking blocks its slot for online customers immediately. Invite SMS (mock)
  goes only to phones with no app account, once per phone per business with a 24h rate limit;
  account phones get the in-app notification instead. Manual bookings link to the customer's
  account when they later sign up with the same phone, never count as the referral-qualifying
  first online booking, and never trigger the referral `too_late` rule.
- Schedule and service-duration edits never cancel or rewrite existing bookings. Owners receive a
  list of affected existing bookings and a warning when a service duration exceeds every free
  working block (D99).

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
- `failed`/dismissed payment keeps the booking unconfirmed and retryable; the mock/test setup can
  simulate success/failure (the reduced dev drawer has no payment control). Money: integer Toman everywhere. Cancellation, refunds and commission
  use the aggregate `depositAmount`, never a single item's deposit (D42).

## Cancellation and refunds (D22/D37 — admin-editable policy, ADM-7)

Policy fields (stored per platform, snapshotted onto each booking — D27):

| Field | Meaning | Seed |
|---|---|---|
| `freeWindowHours` | cancellation inside this window refunds 100% of the deposit | 6 |
| `depositRefundPercent` | % of the deposit refunded when cancelled after the free window | 0 |
| `noShowRefundPercent` | % of the deposit refunded when marked `no_show` | 0 |

Refund math (only the aggregate booking deposit is included):

- **Within the free window:** customer/staff cancellation refunds 100% of the aggregate deposit when
  `now <= startsAt` and the start is within `freeWindowHours`; the customer transition additionally
  requires `now < startsAt` (OQ-15 resolved).
- **After the free window:** customer/staff cancellation uses `depositRefundPercent`; staff use the
  same refund calculation as customers. **Cancelled by the business:** 100% of the aggregate deposit
  is refunded regardless of the customer window.
- **No-show:** uses `noShowRefundPercent`; the current transition guard is strictly after `startsAt`.
- Multi-service cancellation is one booking cancellation; item snapshots remain unchanged for
  reporting and commission calculations. No amount outside the aggregate deposit is included in
  a refund calculation.
- The refund amount and the retained amount are recorded in the ledger.
- **Referral coupon bookings (REF-2, D138 — scoped override of D42):** when a booking paid with a
  referral coupon, the refund percent applies to the amount the customer actually paid
  (`depositAmount − referralDiscountAmount`), while `depositAmount` itself stays the full deposit for
  the business-share and venue-remainder basis. A full refund (free window or business cancellation)
  restores the coupon for reuse; if any amount is retained (late cancel/no-show), the coupon is used
  up, the payment-time `referral_subsidy` ledger entry is fully reversed, and commission/business
  shares are recalculated on the retained amount only. On completion the subsidy entry stands, so
  platform net can go negative (e.g. deposit 100000, 20% coupon, 10% commission ⇒ paid 80000,
  business 90000, net −10000). Coupon terms are snapshotted onto the coupon at issuance and onto the
  booking at use.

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
  central entitlement check; they do not replace commission. Preview mock packages seed the pages
  until an admin saves (D145). The
  generic `maxServices` limit is enforced for online and manual booking creation and availability;
  a missing numeric limit is unrestricted. Final package contents and the price/duration matrix
  remain OQ-17.
- Everything lands in the **ledger** (FIN-7): online payment, commission (+ reversals), business
  share, refunds and package sales. Entries carry an accounting `pending`/`settled` status; current
  mock writers emit `settled` to mean the financial event is final. External bank settlement is a
  separate append-only record: only final, complete, positive retained `business_share` groups for
  `completed`, `cancelled` or `no_show` bookings with no recorded settlement are eligible, and
  recording/reversing a settlement never rewrites ledger rows.
  A package purchase is a negative business ledger amount; `FinanceData.packageSales` reports its
  positive absolute total (D58).
