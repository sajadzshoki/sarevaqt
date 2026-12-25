# Data model

Entities, relations, enums and the future API contract. Conventions (D12): ids are stable strings,
dates are ISO 8601 with offset in Asia/Tehran, money is an integer in Toman, weeks start Saturday,
display is Jalali. Nothing here is a backend yet — the mock implementations speak this contract.

## Entities

```
Province 1─* City 1─* Neighborhood
User (role) ── Business (owner)          Staff (business member, limited role)
PlatformPolicy (cancellation + commission + deposit limits)     ← admin-editable data
Business (mode: booking | showcase) 1─* Service (per-service payment mode + deposit)
Business 1─* ScheduleRule (booking mode only)       Business 1─* Staff 1─* ScheduleRule
Booking *─1 Business  *─1 Customer(User)  *─1 Service  *─? Staff
Booking 1─* Payment  (snapshots: cancellation policy + commission rate, D27)
Booking 1─*? Review (booking-mode reviews after completion)
Booking → Refund → LedgerEntry
Business 1─* BusinessCustomer (manual phone addition, BIZ-20)
User 1─* Favorite(Business)
Admin ── Campaign                         Business *─* Package (via BusinessPackage + entitlement check)
Ledger: per booking — online payment, commission (+ reversal), business share, refunds,
        package sales, settlement status (FIN-7)
Notification: Event → Template → Recipients → Notification (delivery log)
```

| Entity | Key fields |
|---|---|
| **User** | `id`, `phone`, `role` (customer/business/staff/admin), `name`, `avatarUrl?`, `cityId` (required), `neighborhoodId?`, `addressText?`, `lat?`, `lng?`, `passwordSet?`, `businessId?`, `businessMode?`, `favoriteBusinessIds` |
| **Province / City / Neighborhood** | `id`, `name`, `provinceId?`, `cityId?`, `active` (admin-managed, ADM-3) |
| **PlatformPolicy** | `cancellationFreeHours` (seed 6), `depositRefundPercent` (0), `noShowRefundPercent` (0), `commissionRateDefault`, `depositMin`/`depositMax` (percent-or-fixed limits, ADM-7/8/9) — admin-editable data, never constants (D26) |
| **Business** | `id`, `ownerId`, `name`, `categoryId`, `addressText`, `provinceId`, `cityId`, `neighborhoodId`, `mapPin`, `lat?`, `lng?`, `phone` (required for showcase), `gallery`, `rating`, `reviewCount`, `verified`, `status`, **`mode`** (`booking` \| `showcase`, BIZ-16), `commissionRateOverride?` (falls back to platform default in booking mode), `revenueModel` kept only as reporting metadata |
| **Service** | `id`, `businessId`, `name`, `durationMinutes?` and `price?` (optional in showcase catalog; booking-mode validation in BIZ-19), `imageUrl?`, `active`, **`paymentMode`** (`none` \| `deposit`, booking mode only), **`depositKind?`** (`percent` \| `fixed`), **`depositValue?`** — optional deposit, never above `price`; only the deposit is charged online and the remainder is paid at the business (D21/D37) |
| **BusinessCustomer** | `id`, `businessId`, `customerId?`, `phone` (required for manual addition), `createdAt` — BIZ-20; a manually added customer can review without a booking |
| **Staff** | `id`, `businessId`, `userId?`, `name`, `permissions` (manage own bookings / view all), `active` |
| **ScheduleRule** | `id`, `businessId`, `staffId?`, `weekday` (0=Saturday), `startMinute`, `endMinute`, `active` |
| **Booking** | `id`, `businessId`, `customerId`, `serviceId`, `staffId?`, `businessName`, `businessCoverUrl` (customer-list snapshots), `startsAt`, `endsAt`, `status`, `source` (online \| manual), `servicePrice`, `depositAmount`, `paidTotal` (online deposit paid), `balanceDueAtBusiness`, `createdAt`, **snapshots (D27)**: `cancellationPolicy` {`freeWindowHours`, `depositRefundPercent`, `noShowRefundPercent`}, `commissionRate`, `cancelledBy?` (customer \| business \| staff), `refundedAmount?` (never above `depositAmount`) |
| **Payment** | `id`, `bookingId`, `amount` (the online deposit), `kind` (`deposit`), `status` (pending \| succeeded \| failed), `paidAt?` |
| **Review** | `id`, `businessId`, `customerId`, `customerName`, `customerAvatarUrl?`, `bookingId?` (required for booking-mode reviews; optional for a manually added customer, BIZ-20), `source` (`booking` \| `manual_customer`), `rating` (1–5), `text`, `createdAt` |
| **Campaign** | `id`, `title`, `limit` (N users), `usedCount`, `active` |
| **Package / BusinessPackage** | `id`, `name`, `price`, `durationDays`, `limits` (e.g. `maxServices`), `featureFlags`; assignment `status` (active \| expired), `expiresAt`. Contents undecided — groundwork only (D24, PKG-1) |
| **LedgerEntry** | `id`, `bookingId?`, `businessId`, `packageId?`, `type` (see enums), `amount` (signed Toman), `status` (`pending` \| `settled`), `createdAt` — the FIN-7 ledger: online payment, commission, business share, refunds, package sales, settlement status |
| **Notification** | `id`, `event`, `templateId`, `recipients[]`, `payload`, `readAt?`, `createdAt` |

### Business-mode fields

- `Business.mode` is required and is `booking` or `showcase` (BIZ-16). Onboarding and settings use
  the same value; mode-switch validation is defined in booking-rules.md (BIZ-19).
- Showcase services are an optional catalog: `durationMinutes` and `price` may be absent. Booking
  mode requires at least one service with a duration and a working schedule before entry (BIZ-19).
- `ScheduleRule`, slots, payments, deposits and booking finance apply only to booking mode.
- `Business.phone` is required for showcase. Directions use `mapPin` when present, otherwise
  `addressText`; the directions button is hidden only when both are missing (D31).
- `User.lat`/`lng` are retained for optional browser geolocation and a future business-onboarding map
  picker; no map picker is required in Phase 3. City is required and neighborhood is optional.
- `Review.bookingId` is required for booking-mode reviews. A business can manually add a customer by
  phone (BIZ-20); that customer can review with `source: manual_customer` and no booking. The
  customer-management flow is implemented in the later business phase.

## Enums

| Enum | Values |
|---|---|
| `Role` | `guest`, `customer`, `business`, `staff`, `admin` |
| `BookingStatus` | `confirmed`, `in_progress`, `completed`, `cancelled`, `no_show` (+ transient checkout state before confirmation — booking-rules.md) |
| `PaymentMode` (per **service**) | `none`, `deposit` (CUS-16a/b, BIZ-8) |
| `DepositKind` | `percent`, `fixed` (within PlatformPolicy limits, ADM-9) |
| `PaymentStatus` | `pending`, `succeeded`, `failed` |
| `BookingSource` | `online`, `manual` (BIZ-14) |
| `CancelledBy` | `customer`, `business`, `staff` |
| `BusinessStatus` | `active`, `inactive` (already in mock) |
| `BusinessMode` | `booking`, `showcase` (BIZ-16; presentation-only mode has no bookings or commission) |
| `LedgerType` | `online_payment`, `commission`, `commission_reversal`, `business_share`, `refund`, `package_sale` |
| `Weekday` | `0`=Saturday … `6`=Friday |

Status labels are mapped to Persian in the UI, never stored as display strings.

## API contract (frontend prepares for it)

REST-shaped, JSON, same field names as the mocks:

```
POST /auth/otp/request { phone } → { requestId, expiresIn }
POST /auth/otp/verify  { requestId, code } → { session, user, isNewUser } # mock code shown in dev panel (D11)
POST /auth/password/login { phone, password } → { session, user }
POST /auth/onboarding { phone, role, businessMode? } → { session, user }
POST /auth/password { phone, password }                         # setup only in Phase 3
POST /auth/logout
GET  /me → User
PATCH /me → User/Session # profile updates; account replacement sends a complete session
GET  /home?cityId= → { city, categories, promotion, nearby, best }
GET  /businesses?cityId&neighborhoodId&q&onlineBooking=true → BusinessSummary[]  # CUS-21 filter
GET  /businesses/:id → BusinessDetail, services, amenities, gallery, mode, phone?
GET  /businesses/:id/reviews → Review[]  # eligibility: booking-rules.md; showcase OQ-18
GET  /reviews/mine → Review[]  # signed-in customer's profile list (PROF-4)
GET  /businesses/:id/mode → BusinessModeStatus  # BIZ-16/19 guard status
PATCH /businesses/:id/mode { mode } → BusinessModeStatus  # BIZ-16/19; mode-switch guards
GET  /businesses/:id/slots?date&serviceId&staffId? → { slots: [{ startsAt, staffId? }] }
POST /bookings { serviceId, staffId?, startsAt } → Booking            # auto-confirm (D5)
POST /bookings/:id/pay → { payment, booking }                # deposit flow; remainder at business
GET  /bookings?mine|businessId&date → Booking[]
PATCH /bookings/:id/status { status }                                 # transition rules: booking-rules.md
POST /businesses/:id/customers { phone } → BusinessCustomer       # BIZ-20, later business flow
POST /reviews { bookingId?, businessId, rating, text, source? }   # booking or manual_customer
POST /bookings/:id/cancel { by } → { refund, ledger[] }          # policy snapshot on the booking (D27)
POST /bookings/:id/no-show                                       # staff/business marks after free window
GET  /locations/provinces|cities|neighborhoods
GET  /admin/policy ; PATCH /admin/policy                         # ADM-7/8/9, admin-editable data
GET  /ledger?businessId|period → LedgerEntry[]                   # FIN-7, settlement status
GET  /entitlements?businessId → { features[] }                   # one central check (PKG-4)
# business panel, admin, finance, campaigns, packages, notifications: same style
```

Errors: `{ error: { code, message } }` with stable codes the UI maps to the error state.
