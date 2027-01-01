# Data model

Entities, relations, enums and the future API contract. Conventions (D12): ids are stable strings,
dates are ISO 8601 with offset in Asia/Tehran, money is an integer in Toman, weeks start Saturday,
display is Jalali. Nothing here is a backend yet — the mock implementations speak this contract.

## Entities

```
Province 1─* City 1─* Neighborhood
Session / MockAccount (role) ── BusinessDetail (owner)  Staff (business member, limited role)
PlatformPolicy (cancellation + commission + deposit limits)     ← admin-editable data
Business (mode: booking | showcase) 1─* Service (per-service payment mode + deposit)
Business 1─* ScheduleRule (booking mode only)       Business 1─* Staff 1─* ScheduleRule
Booking *─1 Business  *─1 Customer(User)  *─* Service (through ordered BookingItem)  *─? Staff
Booking 1─* BookingItem (one immutable service snapshot per selected service)
Booking 1─* Payment  (one aggregate deposit payment; snapshots: cancellation policy + commission rate, D27)
Booking 1─*? Review (booking-mode reviews after completion)
Booking → Refund → LedgerEntry
Business 1─* BusinessCustomer (manual phone addition, BIZ-20)
User 1─* Favorite(Business)
Admin ── Campaign                         Business *─* Package (via BusinessPackage + entitlement check)
Ledger: per booking — online payment, commission (+ reversal), business share, refunds,
        package sales; external settlement is a separate append-only record (FIN-7)
Notification: Event definition → message template → recipient resolver → account-scoped local inbox item
```

| Entity | Key fields |
|---|---|
| **Session** | `role`, `userId`, `adminAuthenticated?`, `cityId`, `citySelected?`, `neighborhoodId`, `phone?`, `name?`, `avatarUrl?`, `addressText?`, `lat?`, `lng?`, `passwordSet?`, `businessId?`, `businessMode?` |
| **MockAccount (mock only)** | `id`, `name`, `role`, `cityId`, `citySelected?`, `phone`, `businessId?`, `businessMode?`, `password?`, `neighborhoodId?`, `avatarUrl?`, `addressText?`, `lat?`, `lng?`, `active?`, `createdAt?`, `adminPermissions?`; favorites are stored by the favorites service, not a `favoriteBusinessIds` field |
| **Province / City / Neighborhood** | `id`, `name`, `provinceId?` (city), `cityId` (neighborhood; required), optional `lat`/`lng` on city and neighborhood, `active?` (admin-managed, ADM-3) |
| **PlatformPolicy** | `cancellationFreeHours` (seed 6), `depositRefundPercent` (0), `noShowRefundPercent` (0), `commissionRateDefault`, `paymentHoldMinutes` (seed 10), `depositMinPercent`/`depositMaxPercent` and `depositMinFixed`/`depositMaxFixed`, `businessDocumentRequired` — admin-editable data, never constants (D26/D98) |
| **BusinessDetail** | `id`, `name`, `logoUrl?`, `category`, `isVerified`, `rating`, `reviewCount`, `address`, `distanceKm`, `isOpen`, `gallery` (`coverUrl`, `count`, optional `images[]`), `documents?`, `contactVisibility?` (`full` \| `public`), `about`, `serviceCount`, `services`, `amenities`, `mode?`, `ownerId?`, `provinceId?`, `cityId?`, `neighborhoodId?`, `status?`, `rejectionReason?`, `categoryChange?` (owner/admin manage: pending or rejected category request), `approvedAt?`, `approvedBy?`, `createdAt?`, `updatedAt?`, `commissionRateOverride?`, `bookingHorizonDays?`, `phone?`, `addressText?`, `mapPin?`, `lat?`, `lng?`, `scheduleRules?`, `breaks?`, `bookings?`, `reviews?`, `staff?`, `serverTime?`, `cancellationPolicy?`, `commissionRate?` |
| **Service** | `id`, `businessId?`, `name`, `durationMinutes?` and `price?` (optional in showcase catalog; booking creation requires an active service with duration and a price; writes cap duration at 1440 minutes and price at 1_000_000_000 Toman), `imageUrl?`, `active?`, **`paymentMode?`** (`none` \| `deposit`, booking mode only), **`depositKind?`** (`percent` \| `fixed`), **`depositValue?`** — optional deposit, never above `price`; only the deposit is charged online and the remainder is paid at the business (D21/D37) |
| **BusinessCustomer** | `id`, `businessId`, `customerId?`, `phone` (required for manual addition), `name?`, `avatarUrl?`, `createdAt` — BIZ-20; a manually added customer can review without a booking |
| **Appointment** (management dashboard projection) | `id`, `customer` {`id?`, `name`, `avatarUrl?`}, `serviceName`, `startsAt`, `status`; the optional customer ID is available only in authorized management data and stabilizes avatar presentation |
| **Staff** | `id`, `businessId`, `userId?`, `name`, `phone?`, `status?` (`invited` \| `active` \| `rejected` \| `cancelled`), `permissions?` (currently `own_bookings` only), `active`, **`serviceIds?`** (capable services; omitted/empty legacy value means all business services), `scheduleRules?` (defined staff hours replace business hours), `breaks?` (staff breaks) |
| **ScheduleRule** | `id`, `businessId`, `staffId?`, `weekday` (0=Saturday), `startMinute`, `endMinute`, `active` |
| **ScheduleBreak** | `id`, `weekday` (0=Saturday), `startMinute`, `endMinute`, `active`; every active break is contained in an active working window and does not overlap another break |
| **BookingItem** | `serviceId`, `serviceName`, `serviceSnapshot` (full service snapshot), `durationMinutes`, `servicePrice`, `depositAmount`, `balanceDueAtBusiness`; items are ordered and consecutive within one booking |
| **Booking** | `id`, `businessId`, `customerId`, `serviceIds` (ordered), `items` (one snapshot per item), `staffId?`, `businessName`, `businessCoverUrl` (customer-list snapshots), `startsAt`, `endsAt`, `status`, `source` (online \| manual), **`totalDurationMinutes`**, **`totalPrice`**, **`depositAmount`** (aggregate online deposit), `paidTotal` (online deposit paid), **`balanceDueAtBusiness`** (aggregate remainder), `createdAt`, `paymentExpiresAt?` (checkout hold release), **snapshots (D27)**: `cancellationPolicy` {`freeWindowHours`, `depositRefundPercent`, `noShowRefundPercent`}, `commissionRate`, `cancelledBy?` (customer \| business \| staff), `refundedAmount?` (never above aggregate `depositAmount`). Legacy `serviceId`, `serviceName`, `serviceSnapshot`, `servicePrice` fields remain on old records and identify the first item; new records also retain them for compatibility |
| **Payment** | `id`, `bookingId`, `amount` (the single aggregate online deposit), `kind` (`deposit`), `status` (pending \| succeeded \| failed), `paidAt?` |
| **Review / BusinessReview** | `id`, `businessId`, `customerId?`, `customerName`, `customerAvatarUrl?`, `bookingId?` (required by the booking-review workflow; optional for a manually added customer, BIZ-20), `source` (`booking` \| `manual_customer`), `rating` (1–5), `text`, `createdAt`; `ProfileReview` is the smaller profile projection |
| **Campaign** | `id`, `title`, `limit` (N users), `usedCount` (unique redeemed customers), `active`, `createdAt` |
| **CampaignRedemption / CampaignOffer** | redemption `id`, `campaignId`, `customerId`, `createdAt`; offer adds `eligible`, `redeemed`, `remaining`, `canRedeem` (D57) |
| **Package / BusinessPackage** | definition `id`, `name`, `price`, `durationDays`, generic `limits` (e.g. `maxServices`), `featureFlags`, `active`, `createdAt`; assignment adds `businessId`, `packageId`, `packageName?`/`packagePrice?` snapshots, optional `saleKey`, `status` (active \| expired), `expiresAt`, `createdAt`. A preview mock catalog (D145) seeds until an admin saves; final contents remain OQ-17 (D56) |
| **Entitlements** | `businessId`, active `assignments`, additive `features`, merged `limits`; built by the central entitlement helper (D59) |
| **FinanceData** | `serverTime`, `period`, `onlinePayments`, **`packageSales`** (positive absolute package-sale reporting total), `grossCommission`, `commissionReversed`, `commission`, `refunds`, `businessShare`, `entries` (signed ledger rows) |
| **LedgerEntry** | `id`, `bookingId?`, `businessId`, `packageId?`, `type` (see enums), `amount` (signed Toman from the business perspective; package purchase is negative), `status` (`pending` \| `settled`), `createdAt` — ledger rows cover online payment, commission, business share, refunds and package sales. `settled` means the accounting event is final; external settlement is stored separately in `SettlementRecord`/`SettlementReversalRecord`, so recording or reversing a settlement does not mutate ledger rows |
| **NotificationItem** | `id`, `kind` (`booking.created` \| `booking.status_changed` \| `business.status_changed` \| `staff.invitation`), `recipientUserId`, `bookingId?`, `businessId`, `businessName`, `status?`, `businessStatus?`, `staffName?`, `invitationStatus?`, `previousStatus?`, `reason?`, `titleKey`, `messageKey`, `createdAt`, `read` — mock/local inbox data; no contact or exact-location payload |

### Business-mode fields

- `BusinessDetail.mode` is optional on legacy payloads and is `booking` or `showcase` when present;
  the services normalize an absent value to `booking` (BIZ-16). Onboarding and settings use the same
  value; mode-switch validation is defined in booking-rules.md (BIZ-19).
- Showcase services are an optional catalog: `durationMinutes` and `price` may be absent. The separate
  mode-switch guard requires an active service with a duration and a working schedule; actual booking
  creation additionally requires the service to satisfy `isBookableService` (including a price).
- `ScheduleRule`, slots, payments, deposits and booking finance apply only to booking mode.
- `bookingHorizonDays` defaults to 30 when absent. It is a number of calendar days including
  today, so the customer strip has at most 30 days by default; Phase 5 edits the business setting.
- `Booking.items` is the source of truth for new multi-service bookings. Aggregate totals are
  stored on the booking for cancellation/payment queries; item snapshots are never rewritten when
  a service later changes. Legacy single-service records are read through the compatibility
  helper and remain cancellable/reviewable.
- `Business.phone` is required for showcase. Directions use `mapPin` when present, otherwise
  `addressText`; the directions button is hidden only when both are missing (D31).
- For booking-mode public detail, `address` is the city/neighborhood label. `projectBusinessPrivacy`
  removes `phone`, exact `addressText`, `mapPin`, `lat` and `lng` unless the viewer has a confirmed or
  completed booking for that business or is an authorized owner, staff member, or dual-factor
  admin (`adminAuthenticated=true`). An OTP-only admin session gets the same public projection as
  an anonymous viewer. Showcase remains full; `contactVisibility` tells the UI which projection it
  received (D63). The API server and the mock/client projection must apply the same rule.
- `User.lat`/`lng` are retained for optional browser geolocation and a future business-onboarding map
  picker; no map picker is required in Phase 3. City is required. Neighborhood is required only when
  the selected city has active neighborhoods (D161); city selection may still leave it empty until
  the profile location form is saved.
- `Review.bookingId` is required for booking-mode reviews. A business can manually add a customer by
  phone (BIZ-20); that customer can review with `source: manual_customer` and no booking. Phase 5(b)
  implements the owner/admin customer-management routes; the Phase 3 profile list remains read-only.

### Discovery filters (CUS-29)

`DiscoveryFilters` contains the selected `cityId` scope plus optional `offset`/`limit` for pagination and optional `neighborhoodId`, `query`,
`categoryId`, `mode` (with legacy `onlineBooking` compatibility), `minRating`, `minReviews`,
`verified`, `open`, `amenities` and `sort`. `lat`/`lng` are optional user-origin coordinates used
only for distance sorting; they are not business contact fields. Services calculate distance before
projecting summaries: booking-mode distance uses the approximate point from neighborhood
coordinates, otherwise city coordinates; a city without coordinates still lists, exact
coordinates and extra contact fields are omitted, while
showcase summaries retain their existing payload. The URL uses `q`, `neighborhood`,
`category`, `mode` (or legacy `online`), `minRating`, `minReviews`, `verified`, `open`, `amenities`
and `sort`; `cityId` remains the scope. Paginated responses may also include `total`, `offset`, `limit`,
and `hasMore`. `DiscoveryResult.businesses` uses the public
`BusinessSummary` shape, with optional `isVerified`, `isOpen` and `amenities` for those filters.
The sheet edits a draft and writes these params only when applied; active chips and clear-all use
the same parser/serializer. `verified` remains a legacy service/URL compatibility field; the current
filter sheet does not expose it and approval status is authoritative (D78). The real API server must
apply the filters and the D63 privacy projection server-side as well.

### Campaign and entitlement rules

- `firstNCustomerIds` considers active customer accounts only and sorts by `createdAt`, then `id`.
  Seed timestamps are fixed; legacy saved accounts are backfilled deterministically after the seed
  cohort. The cohort and remaining capacity are evaluated by the service, not by the browser.
- `CampaignOffer.remaining = max(0, limit - usedCount)`. `canRedeem` additionally requires cohort
  membership, no previous redemption, and an active campaign. Admin manual recording requires a
  `customerId`; customer self-redemption ignores any attempt to act for another account.
- `buildEntitlements` includes only assignments whose `status` is `active` and whose `expiresAt` is
  after scenario/server time. Numeric limits merge by maximum, boolean flags by logical OR, and
  string metadata by assignment creation order. A missing numeric limit is unrestricted.
- `maxServices` applies to the number of distinct services in an online or manual booking sequence.
  Availability returns no slots for an excessive sequence; creation rejects it with
  `booking:entitlement_limit`. Other admin-defined limits/flags remain data for future rules (OQ-17).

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
| `BusinessStatus` | `pending`, `approved`, `rejected`, `suspended`; legacy `active`/`inactive` values are accepted only at the persistence compatibility boundary (D77) |
| `BusinessMode` | `booking`, `showcase` (BIZ-16; presentation-only mode has no bookings or commission) |
| `LedgerType` | `online_payment`, `commission`, `commission_reversal`, `business_share`, `refund`, `package_sale` |
| `Weekday` | `0`=Saturday … `6`=Friday |

Status labels are mapped to Persian in the UI, never stored as display strings.

## API contract (proposed; domain server incomplete)

The paths below are a REST-shaped contract. B2 implemented auth, sessions and `GET/PATCH /me`.
Other paths are not a claim that those endpoints exist. The implemented frontend clients remain the
source of truth for current paths and payloads (`src/services/*/api.ts`); remaining server
authorization, persistence and privacy enforcement stay OQ-23. Paths are shown without the clients'
`/api` prefix for readability:

```
POST /auth/otp/request { phone } → { requestId, expiresIn }
POST /auth/otp/verify  { requestId, code } → { session, user, isNewUser } # mock demoCode is 1234 (D11)
POST /auth/password/login { phone, password } → { session, user }
POST /auth/onboarding { phone, role, businessMode? } → { session, user }
POST /auth/password { phone, password }                         # setup only in Phase 3
POST /auth/logout
GET  /me → Session / account projection
PATCH /me → Session # profile updates; account replacement sends a complete session
GET  /home?cityId=&lat?&lng= → { city, categories, promotion, nearby, best } # optional user origin for distance sorting
GET  /discovery?cityId&neighborhoodId&q&categoryId&mode&minRating&minReviews&verified&open&amenities&sort&lat&lng → DiscoveryResult  # CUS-21/CUS-29; public summary projection
GET  /businesses/:id → BusinessDetail, services, amenities, gallery, mode, phone?, bookingHorizonDays?
                       # public payload omits private appointment collections
POST /businesses → BusinessDetail  # owner create; session owner; starts pending
GET  /businesses/:id/manage → BusinessDetail  # owner/admin: all; staff: own bookings + own schedule only
PATCH /businesses/:id/manage → BusinessDetail  # owner/admin; commissionRate is admin-only
POST/PATCH /businesses/:id/manage/services[/:serviceId] → BusinessDetail  # owner/admin
POST/PATCH /businesses/:id/manage/schedule[/:ruleId] → BusinessDetail  # owner/admin; staff only own staffId
POST/PATCH /businesses/:id/manage/staff[/:staffId] → BusinessDetail  # owner/admin
GET  /businesses/:id/reviews → Review[]  # eligibility: booking-rules.md; showcase OQ-18
GET  /reviews/mine → Review[]  # signed-in customer's profile list (PROF-4)
GET  /businesses/:id/mode → BusinessModeStatus  # BIZ-16/19 guard status
PATCH /businesses/:id/mode { mode } → BusinessModeStatus  # BIZ-16/19; mode-switch guards
GET  /businesses/:id/availability?serviceIds&date?&staffId? → {
  serverTime, horizonDays, date?, days: [{ date, available, reason?, slotCount }], slots: [{ startsAt, endsAt, staffId? }],
  takenSlots: [{ startsAt, endsAt, staffId? }]
} # Jalali-day strip + available/disabled-taken cells; breaks are omitted (CUS-23/D98)
POST /bookings { businessId, serviceIds, serviceId?, startsAt, staffId? } → Booking
POST /bookings/:id/pay → { payment, booking, redirectUrl }   # B5: Zarinpal or Dev simulator URL (D150)
GET  /bookings/:id/payment → { payment, booking }            # client reads status; never trusts redirect params
# Gateway callback hits the server, which verifies, then redirects to the web app or an Android deep link.
# A pending payment with no callback is still re-checked by the server. Mock pay stays until B5.
GET  /bookings?mine=true → Booking[]                         # own customer bookings
POST /bookings/:id/cancel { by } → { booking, refundedAmount, ledger[] }
GET  /businesses/:id/slots?serviceId&date&staffId? → BookingSlot[]
GET  /businesses/:id/manage/appointments?date? → Booking[]       # owner all; staff own only
PATCH /businesses/:id/manage/appointments/:bookingId/status { status } → Booking
POST /businesses/:id/manage/appointments → Booking               # BIZ-14 manual booking
GET  /businesses/:id/manage/customers → BusinessCustomer[]       # owner/admin
POST /businesses/:id/manage/customers { phone, name? } → BusinessCustomer # BIZ-20
GET  /businesses/:id/manage/finance?period=month|all → FinanceData # owner/admin; signed ledger
POST /reviews { bookingId?, businessId, rating, text, source? }   # booking or manual_customer
# No customer PATCH /bookings/:id/status or POST /bookings/:id/no-show client exists;
# management status transitions use the management route above and booking-rules.md.
GET  /locations/provinces|cities|neighborhoods
GET  /admin/policy ; PATCH /admin/policy                         # ADM-7/8/9, admin-editable data
GET  /ledger?businessId|period → LedgerEntry[]                   # FIN-7, settlement status
GET  /admin/campaigns → Campaign[]                               # CMP-1..4, dedicated admin auth
POST /admin/campaigns { id?, title, limit, active? } → Campaign[]
GET  /campaigns/offers → CampaignOffer[]                         # signed-in customer only
POST /campaigns/:id/redemptions { customerId? } → Campaign       # self, or admin manual record
GET  /admin/packages → PackageDefinition[]                       # PKG-1, no seeded contents
POST /admin/packages { id?, name, price, durationDays, limits, featureFlags, active? }
GET  /admin/packages/assignments → BusinessPackage[]              # admin assignment history
POST /admin/packages/assignments { businessId, packageId, idempotencyKey? } → BusinessPackage
GET  /businesses/:id/packages/assignments → BusinessPackage[]    # member/admin status, incl. expired
GET  /entitlements?businessId → { businessId, features[], limits, assignments[] } # PKG-4 central check
# business panel, admin, finance, campaigns, packages, notifications: same style
```

Errors: `{ error: { code, message } }` with stable codes the UI maps to the error state.
