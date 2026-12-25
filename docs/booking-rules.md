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
| (new) | `confirmed` | system | immediately when the service has no online payment; after successful payment for deposit/full (CUS-15, D5). No business approval step. |
| `confirmed` | `in_progress` | business, staff (own) | service started (BIZ-12/13) |
| `in_progress` | `completed` | business, staff (own) | service finished; unlocks the review (CUS-19) |
| `confirmed`, `in_progress` | `cancelled` | customer (own), business, staff (own) | refunds per the cancellation policy below (CUS-20, D22) |
| `confirmed` | `no_show` | business, staff (own) | customer did not arrive after the free window; refund per no-show percent *(proposed OQ-12)* |
| `completed`, `no_show` | — | — | terminal; booking-mode review allowed once from `completed`; manually added customers use BIZ-20 |

All transitions go through `PATCH /bookings/:id/status`; the client never fakes a transition the
API would reject. `completed` is required by the "today" stats; `no_show` exists because the
cancellation policy has a no-show refund percent.

## Reviews

- Booking-mode reviews retain the completed-booking rule: one review from a `completed` booking
  (CUS-19).
- A business can manually add a customer by phone (BIZ-20). That customer can review the business
  without a booking using `source: manual_customer`; this is the showcase review path (D30).
- The Phase 3 profile screen lists the signed-in customer's reviews; it does not implement the later
  business customer-management flow.

## Business mode (BIZ-16..20, CUS-21)

- `booking` uses the existing booking, slot, payment, cancellation and commission rules.
- `showcase` is presentation only: no booking button, slot calculation, booking creation, payment or
  deposit flow, booking finance, or commission. The page shows call and directions instead; services
  are an optional catalog with optional prices. The business panel hides schedule, appointments,
  booking finance and deposit settings.
- Customers can search, bookmark and review showcase businesses, and lists expose online-booking
  status with a filter. For review eligibility, a business can manually add a customer by phone
  (BIZ-20); that customer can then review with `source: manual_customer` and no booking. The manual
  customer-management flow belongs to the later business phase, not the Phase 3 profile list.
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

## Slot calculation

- Only booking-mode businesses calculate slots; showcase businesses have no slots.
- Inputs: business `ScheduleRule`s (per weekday, optionally per staff), the selected service's
  `durationMinutes`, the selected date, existing bookings.
- Week starts **Saturday**; display Jalali, timezone **Asia/Tehran**; "today" is payload
  `serverTime`, not the device clock (D12).
- A slot is free when `[start, start + duration)` fits entirely inside an active working window
  and does not overlap any non-cancelled/non-no-show booking for the same resource.
- Slots before `serverTime` are not offered. Granularity = the schedule rule's start/end minutes.
  No buffer between bookings unless one is added to the schedule data later.
- Slow/empty/error scenarios come from the mock layer, not from the slot logic.

## Overlaps

- The conflict resource is the **staff member** when one is selected (CUS-13); a booking with no
  staff conflicts at the **business** level.
- Overlap test: `existingStart < newEnd && newStart < existingEnd`, excluding `cancelled`.
- **Manual bookings (BIZ-14, phone or walk-in) run the exact same test** — one code path (D6).
- Two bookings may share a time only if they are for different staff.

## Staff

- Staff assignment is optional per booking; if the business has one or no staff, the picker is
  skipped (the flow stays short).
- Staff role sees only own bookings and own schedule (BIZ-10b); the business owner sees all.
- Staff cannot widen slots beyond the business schedule rules.

## Payment (D21 — per service, OQ-6 resolved)

Payment mode is set **per service** (BIZ-8): `none` (pay at the business), `deposit`, `full`.

| Mode | Charged online at booking | Confirmation |
|---|---|---|
| `none` | nothing | immediately `confirmed` |
| `deposit` | the deposit (percent of price or fixed Toman, within admin limits ADM-9) | `confirmed` after `succeeded` |
| `full` | the full price | `confirmed` after `succeeded` |

- A `full` service may also define a **deposit amount** — it is the part of the payment held for
  cancellation and used as the commission base. It is part of the price, never added on top
  *(proposed OQ-13)*.
- Deposit configuration (percent or fixed) must fall inside the admin-set limits (ADM-9).
- `failed`/dismissed payment keeps the booking unconfirmed and retryable; the dev panel can
  simulate success/failure. Money: integer Toman everywhere.

## Cancellation and refunds (D22 — admin-editable policy, ADM-7)

Policy fields (stored per platform, snapshotted onto each booking — D27):

| Field | Meaning | Seed |
|---|---|---|
| `freeWindowHours` | cancellation inside this window after booking = full refund | 6 |
| `depositRefundPercent` | % of the deposit refunded when cancelled after the free window | 0 |
| `noShowRefundPercent` | % of the deposit refunded when marked `no_show` | 0 |

Refund math:

- **Within the free window:** everything paid is refunded, 100% *(proposed OQ-15)*.
- **After the free window / no-show:** the deposit is refunded per the policy percent; **anything
  paid above the deposit is always refunded** (a `full` payment minus its deposit portion).
- **Cancelled by the business:** 100% refund, always.
- The refund amount and the retained amount are recorded in the ledger.

## Commission and revenue (D23/D24/D25 — OQ-9 resolved)

- Showcase businesses have no commission (BIZ-18); the booking-mode rules below do not apply to them.
- The platform takes a **commission percent of the deposit only** — never of the full price, never
  of above-deposit money. No deposit ⇒ no commission.
- The rate is platform data: admin default (ADM-8) with an optional per-business override; the
  rate **used by each booking is snapshotted onto it** (D27).
- **No commission on refunded money:** if part of the deposit is refunded, commission is reversed
  proportionally — net commission = rate × deposit the business keeps *(proposed OQ-14)*.
- **Packages are separate and additive** (D24): they unlock pro features via one central
  entitlement check; they do not replace commission. Final package contents are undecided —
  groundwork only (PKG-1..4).
- Everything lands in the **ledger** (FIN-7): online payment, commission (+ reversals), business
  share, refunds, package sales, settlement status.
