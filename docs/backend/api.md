# Backend API contract (B0)

Compared on 2026-12-29 against every `src/services/*/api.ts` and `mock.ts`, plus
[data-model.md](../data-model.md). The frontend clients are the current path/payload source of
truth. [data-model.md](../data-model.md) still says the server is unimplemented and its path list
is abbreviated. Schema: [schema.md](schema.md). Rules: [backend-rules.md](../backend-rules.md).

B1 added a Nest server with health and the shared error shape. B2 added auth, sessions and
`GET/PATCH /me`. B3a added public catalog reads: locations, categories, businesses, services,
discovery and home. B3b-1 adds catalog writes, approval and service disable; uploads and
ADM-3b stay later. Approved owner category changes wait for admin review (D165). Mock
enforcement is not server enforcement (OQ-23).

## Transport

B1 added `src/services/http.ts`. Every `src/services/*/api.ts` client uses it.

| Topic | B1 client | Server still to do |
|---|---|---|
| Base URL | `VITE_API_BASE_URL`, default same-origin `/api`. `dev:api` proxies `/api` to `127.0.0.1:3000`. | Domain routes from B2 on. |
| Auth token | `credentials: "include"`; Android Bearer from secure storage; CSRF header from the `csrf` cookie. | B2 issues HttpOnly `sid` on web (`SameSite=Lax`) and a Bearer token for `x-client-platform: android`. Production web and API are same-origin. CSRF is required when a `sid` cookie is present. |
| Errors | Reads `{ error: { code, message } }` and throws `Error` with that `code`. | Keep the same codes. |
| Unknown fields | Unchanged. | Validate every input; reject unknown fields. |
| Pagination | Only discovery sends `offset`/`limit`. Other lists expect a full array (D148). | B3a paginates discovery/business/category/service lists (default 15, max 50). Location lists stay full arrays. The discovery client pages through when `limit` is omitted. |

Public endpoints (no session): OTP request/verify, password login, admin login, onboarding,
locations, home, discovery, public business detail, public reviews, content, support, published
releases, referral preview, staff-invitation GET. Every other endpoint is private.

## Fields the client must not decide

The server derives these from the session, catalog, policy and clock. Request bodies that include
them are ignored or rejected.

| Field | Why |
|---|---|
| `role`, `userId`, `adminAuthenticated`, `passwordSet`, `businessId`, `referralCode` | Identity. `PATCH /me` today sends a full `Session`. |
| `cancelledBy` / cancel body `{ by }` | `AppointmentsScreen` always sends `"customer"`. Refund math depends on who cancelled. |
| `customerId` on booking, review, campaign self-redeem | Taken from the session. Admin manual campaign redeem may send `customerId`. |
| `depositAmount`, `totalPrice`, `paidTotal`, `commissionRate`, `cancellationPolicy` | Snapshots computed at create (D27). |
| Payment `amount` | Server computes deposit minus referral discount (D138). Gateway amount is verified server-side. |
| `source` on reviews | Derived from booking vs manual-customer eligibility. |
| Review `customerName` / avatar | Copied from the account. |
| `rating` / `reviewCount` | Stored counters. |
| Onboarding `phone` | Must match the verified OTP phone, not a free body field. |
| Package `packagePrice` / entitlements | Catalog + assignment snapshots. |
| Settlement `amount` | Eligible `business_share` total at request/record time. |

Onboarding may send `role` only as `customer` \| `business` (the user chooses the account type).
Staff and admin roles are never self-assigned.

## Payment redirect

`POST /bookings/:id/pay` today has no body and returns `{ payment, booking }` immediately.
The mock reads a local `paymentOutcome`. `BookingSheet` treats that as the final result.

B5 `pay` returns `{ payment, booking, redirectUrl }` for Zarinpal or the Dev simulator (D150).
The gateway callback hits the server, which verifies, then redirects to the web app or an
Android deep link. The client never trusts redirect params and reads `GET /bookings/:id/payment`.
A pending payment with no callback is still re-checked by the server. Callback handling is
idempotent. A success after hold expiry does not confirm the booking and refunds the paid
amount in full (D148).

## Contract vs `data-model.md`

The data-model list is incomplete. Clients also call:

- `POST /auth/admin/login`, `POST /auth/password/otp`
- `POST /auth/onboarding` with optional `referralCode`
- `GET/PATCH /me` (data-model mentions GET; clients also replace the whole session)
- `GET /dashboard`, `GET /me/favorites`, `POST /me/favorites/:businessId`
- `POST /businesses` (owner create)
- `PUT /businesses/:id/manage/schedule/draft`
- `GET/POST /businesses/:id/manage/settlements`, `POST .../settlements/requests`, `GET .../founding`
- Staff invitations under `/businesses/:id/manage/staff/...` and `/staff-invitations/:requestId`
- Referrals, admin CRUD, content, support, feedback, releases
- Home payload is `{ city, hasUnreadNotifications, categories, promotion, nearbyBusinesses }`, not `{ nearby, best }`
- Discovery uses query `query` (client) while the URL/docs also mention `q`
- `GET /ledger` is in data-model; no client calls it. Finance uses `/businesses/:id/manage/finance` and `/admin/finance`
- Customer notification inbox is local (`src/lib/notifications.ts`); only admin has `/admin/notifications`

`data-model.md` `BookingStatus` omits `checkout`; `src/types/models.ts` includes it.
`LedgerType` in types includes `referral_subsidy` and `manual_booking`; data-model does not.

Auth mock codes use a space: `auth: invalid_otp`. Other domains use `domain:code`. The UI matches
those exact strings (`OtpScreen`, `BookingSheet`). Keep them.

## Domain map (clients)

Paths below include the `/api` prefix the clients use.

### Auth / session — `auth`, `session`

| Client | Method | Mock notes |
|---|---|---|
| `requestOtp` | `POST /api/auth/otp/request` `{ phone }` → `{ requestId, expiresIn, demoCode? }` | Mock TTL 5 min; `demoCode` is mock-only. Server TTL 2 min; never return the code in production. |
| `verifyOtp` | `POST /api/auth/otp/verify` | New phone → guest session (15 min) + `isNewUser`. A new OTP request invalidates earlier unused codes. |
| `loginWithPassword` | `POST /api/auth/password/login` | |
| `loginAdmin` | `POST /api/auth/admin/login` `{ requestId, phone, code, password }` | Missing from data-model list. Sets `adminAuthenticated`. |
| `completeOnboarding` | `POST /api/auth/onboarding` | Client sends `role`. |
| `requestPasswordOtp` | `POST /api/auth/password/otp` | Missing from data-model list. |
| `setPassword` | `POST /api/auth/password` | Body includes `phone`, OTP, passwords. |
| `logout` | `POST /api/auth/logout` | Mock only clears OTP records. |
| `get` / `update` / `replace` | `GET/PATCH /api/me` | Mock merges any session field, including `role`. Server validates type and length of each profile field (D159). |

### Discovery — `home`, `discovery`, `business`, `locations`, `favorites`

| Client | Method |
|---|---|
| `getHome` | `GET /api/home?cityId&lat?&lng?` — nearby capped at 15; booking-mode distance uses the approximate point |
| `search` | `GET /api/discovery?...` — always paginated (default 15, max 50); client never loops all pages; Persian query is normalized |
| `getBusinessDetail` | `GET /api/businesses/:id` — 404 → `null`. Public payloads omit `ownerId`, `status` and `referralCode`. Client loads `/me` and `/bookings?mine=true` to project privacy |
| locations | `GET /api/locations/provinces\|cities\|neighborhoods?cityId=` — cities and neighborhoods may include optional `lat`/`lng` |
| favorites | `GET /api/me/favorites`, `POST /api/me/favorites/:businessId` (toggle) |

Server must apply CUS-29 filters and D63 privacy itself. Client projection is defense in depth only.

### Booking — `booking`, `business-mode`

| Client | Method | Gap |
|---|---|---|
| `getSlots` | `GET /api/businesses/:id/slots?serviceId&date&staffId?` | |
| `getAvailability` | `GET /api/businesses/:id/availability?serviceIds&date?&staffId?` | |
| `create` | `POST /api/bookings` | Body may include `referralCouponId`. Server sets money fields. |
| `pay` | `POST /api/bookings/:id/pay` | No gateway redirect. |
| `listMine` | `GET /api/bookings?mine=true` | Unpaginated. |
| `cancel` | `POST /api/bookings/:id/cancel` `{ by }` | Client chooses `by`. |
| mode | `GET/PATCH /api/businesses/:id/mode` | Owner only. |

### Management — `management`, `staff-invitations`, `dashboard`

Owner/admin: full manage payload. Staff: own bookings and own schedule only (D46).
`commissionRate` on `PATCH .../manage` is admin-only; mock already rejects owners.
Owner manage payload may include `categoryChange` `{ id, status, requestedCategory, rejectionReason? }`.
Public reads omit that field and keep the approved category until admin approve.
Booking-mode public `address` is the city/neighborhood label; street `addressText`,
`mapPin`, `lat` and `lng` stay on authorized owner/staff payloads and on a dual-factor
admin session (`role=admin`, `userId`, `adminAuthenticated=true`) (D63). An OTP-only
admin session receives the same public booking-mode projection as an anonymous viewer.

B3b-1 admin also serves `GET /admin/notifications`, `POST /admin/category-changes/:id/approve`
and `POST /admin/category-changes/:id/reject` `{ reason }`. Notification lists and read
updates are limited to the authenticated admin's `recipientUserId`. Approve/reject claim the request
inside the transaction only while it is still `pending`; a later or concurrent review returns
409 `admin:category_change_not_pending`. Duplicate owner registration is 409
`business:already_exists`.

Also: services, schedule, staff, appointments, manual booking, customers, finance,
settlements, founding. Documents today travel as `dataUrl`; the server stores private files.

Staff invite/resend/cancel/get/respond are implemented in clients and absent from the data-model path list.
Public invitation GET returns name/phone/status only.

### Reviews, campaigns, packages, referrals

Reviews: `GET /api/reviews/mine`, `GET /api/businesses/:id/reviews`, `POST /api/reviews`.
Client may send `source`; server decides eligibility.

Campaigns: admin list/save; customer `GET /api/campaigns/offers`; redeem may send `customerId`.

Packages: admin catalog/assign; member `GET .../packages/assignments`; `GET /api/entitlements?businessId=`.

Referrals: preview/apply/mine/business/admin. Apply failures return 200 `{ ok: false, reason }`.

### Admin, content, feedback, releases

Admin client covers businesses, users, reviews, notifications, banner, admins, locations,
categories, content, support, versions, feedback, bookings, finance, settlements, founding, policy.
All require `role=admin` and `adminAuthenticated`. Section permissions are mock-enforced.

Content/support/feedback/releases match the clients. Release dismiss is local-only after a
mandatory check. Customer notification list/read has no API client.

## Error codes the UI or tests already depend on

Keep these exact `code` values (message may be Persian or English; UI keys off `code`):

`auth: invalid_otp`, `auth: invalid_phone`, `auth: invalid_credentials`, `auth: invalid_password`,
`auth: account_not_found`, `auth:login_required`,
`booking:authentication_required`, `booking:not_available`, `booking:invalid_deposit`,
`booking:invalid_staff`, `booking:coupon_unavailable`, `booking:payment_unavailable`,
`booking:slot_unavailable`, `booking:not_found`, `booking:forbidden`, `booking:entitlement_limit`,
`review:authentication_required`, `review:not_found`, `review:invalid`, `review:not_eligible`,
`review:already_exists`,
`business:not_found`, `business:forbidden`, `business:invalid`, `business:invalid_location`,
`business:invalid_horizon`, `business:invalid_commission`, `business:invalid_phone`,
`business:invalid_document`, `business:document_required`, `business:already_exists`,
`business:showcase_hidden`, `business:service_not_found`, `business:invalid_service`,
`business:invalid_deposit`, `business:schedule_not_found`, `business:invalid_schedule`,
`business:invalid_staff`, `business:invalid_break`, `business:staff_not_found`,
`business:showcase_schedule_hidden`, `business:invalid_customer`,
`business_mode:not_found`, `business_mode:forbidden`, `business_mode:booking_requirements`,
`business_mode:future_bookings`,
`staff:account_not_eligible`, `staff:already_assigned`, `staff:already_active`,
`staff:account_not_found`, `staff:invitation_not_pending`, `staff:invitation_not_found`,
`staff:invalid_invitation`, `staff:invitation_required`,
`campaign:forbidden`, `campaign:customer_required`, `campaign:not_found`, `campaign:inactive`,
`campaign:not_eligible`, `campaign:limit_reached`, `campaign:invalid`, `campaign:limit_below_used`,
`package:forbidden`, `package:invalid`, `package:invalid_limit`, `package:not_found`,
`package:inactive`, `package:business_not_found`, `package:idempotency_conflict`,
`admin:forbidden`, `admin:invalid`, `admin:invalid_policy`, `admin:not_found`,
`admin:invalid_settlement`, `admin:no_eligible_settlement`, `admin:already_reversed`,
`admin:invalid_owner`, `admin:invalid_business`, `admin:owner_exists`, `admin:invalid_status`,
`admin:rejection_reason_required`, `admin:category_change_not_pending`, `admin:invalid_commission`, `admin:invalid_user`,
`admin:phone_exists`, `admin:self_protected`, `admin:invalid_location`, `admin:invalid_content`,
`settlement:invalid_destination`, `settlement:request_pending`, `settlement:nothing_to_settle`,
`feedback:login_required`, `feedback:invalid`,
`dashboard:forbidden`,
`release:not_dismissible`.

HTTP mapping (proposed): 400 validation, 401 unauthenticated, 403 forbidden, 404 not found,
409 conflict (slot, duplicate, idempotency), 429 rate limit. Never leak SQL or stacks.

SMS send failure: `auth:sms_failed` (new; client does not handle it yet).

## Defaults recorded for later phases

See D147, D148 and D150. B0 owner questions for payment and lists are closed.
