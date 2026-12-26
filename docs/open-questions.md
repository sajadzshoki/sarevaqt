# Open questions

Anything undecided. Never invent product rules — put them here and ask. Newest on top.
Anything with a **proposed default** is waiting for a yes/no before the phase that needs it.

- **OQ-24 — Home category presentation conflict.** The current Home code renders a neutral, compact
  four-column grid (the 19-point request), while older feature/decision text requests image-backed
  tiles and a horizontal carousel. Choose one presentation and update features, design-system and code
  together; do not silently treat the historical statements as current requirements.
- **OQ-25 — Literal black Home header wordmark.** The current light header uses `text` (`#15113A`),
  not pure black. Confirm whether the earlier black-color request means literal `#000000` or the
  existing dark-navy text token; the header must remain static.
- **OQ-23 — Real API-server discovery and privacy enforcement.** The mock and frontend API clients
  implement the CUS-29 filter contract and D63 public projections, but the real server must apply
  the same filtering, authorization and persistence rules itself. The client projection is only a
  defense-in-depth measure and is not a substitute for server-side enforcement. This remains open
  for the Phase 7 backend API contract.
- **OQ-10 — Push infrastructure (Phase 7).** Real push needs FCM and a wrapped app (Capacitor);
  until then notifications are in-app/mock. *Proposed default:* mock-first through Phase 6.
- **OQ-11 — On-device performance.** The blur/transform budget is built for a mid-range Android
  phone but has only been verified headless. Needs a real-device pass in Phase 7.
- **OQ-17 — Package contents (PKG).** Which features a package unlocks and its price/duration
  matrix are undecided. The generic admin-defined structure (name, price, duration, limits, feature
  flags), assignment/status UI and central entitlement check are implemented; no contents are seeded
  (D56/D59).

## Resolved (kept for the record)

- **OQ-16** → normal browsers use `BrowserRouter`; Android WebView uses the implemented `HashRouter`
  fallback (D75). Physical-device deep-link verification remains part of REL-2/OQ-11.
- **OQ-12** → business or own staff marks `no_show` manually strictly after `startsAt` in the current
  mock guard; it is terminal and uses `noShowRefundPercent` on the aggregate deposit (D47). The
  `freeWindowHours` field affects cancellation refund math, not this no-show guard.
- **OQ-14** → commission is recorded on successful deposit payment and reversed proportionally on
  refund, so net commission is rate × deposit retained by the business (D48).
- **OQ-15** → customer/staff cancellation inside `freeWindowHours` refunds 100% of the deposit;
  afterward `depositRefundPercent` applies. No-show uses `noShowRefundPercent`. Business cancellation
  refunds 100% of the deposit. No amount outside the aggregate deposit is included (D22/D37/D47).
- **OQ-18** → manual phone-added customers can review without a booking (`manual_customer`, BIZ-20/D30).
- **OQ-19** → future bookings are `confirmed`/`in_progress` with `endsAt` after `serverTime`, including
  manual bookings; `cancelled`/`no_show` excluded (D31).
- **OQ-20** → the mode-switch guard requires an active service with `durationMinutes > 0` and an active
  valid schedule rule (`startMinute < endMinute`). Actual booking creation additionally requires each
  selected service to satisfy `isBookableService`, including a price (D31 and current booking service).
- **OQ-21** → showcase phone is required; directions use `mapPin`, else `addressText`, and are hidden
  only if both are missing (D31).
- **OQ-22** → Phase 3 includes mode selection/settings, switch guards and the online-booking filter in
  new screens only (D29); approved screens remain unchanged.
- **OQ-1** → `react-router` v7 (D14). **OQ-2** → React context (D15). **OQ-3** → typed `t()`
  (D16). **OQ-4** → Radix UI with our tokens (D17).
- **OQ-5** → cancellation rules defined, admin-editable, seeds 6h/0%/0% (D22, booking-rules.md).
- **OQ-6** → payment per service: no online payment or an optional deposit, percent/fixed within
  admin limits and never above the service price (D21/D37).
- **OQ-7** → admin uses OTP plus a required password (D18).
- **OQ-8** → keep the approved look; revisit contrast before release (D18b).
- **OQ-9** → commission = % of deposit only, admin default + per-business override; packages
  separate/additive with entitlement check; contents → OQ-17 (D23/D24).
- Framework conflict (Nuxt vs the existing React UI) → **D1**: keep the existing stack.
- Mock dates are rebased to the scenario's `now` in the data layer (real time by default, custom
  time in the dev panel). The visual baseline script pins `2025-12-10` only for deterministic shots.
- Parallax and photo-morph fallbacks: plain still cover and fades — implemented, design-system §10.
