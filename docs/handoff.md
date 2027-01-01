# Handoff — Sar Vaght

Updated 2027-01-02 (B3b-1 client D63 dual-factor admin projection on `backend/b3b1-business`). This is the
current handoff; older reports/screenshots are historical unless revalidated here.

## Current revision

- Branch: `backend/b3b1-business`, merged with latest `stage`. B2, B3a and the pre-review
  B3b-1 catalog writes are on `stage`. Review fixes for booking-mode street-address hiding,
  dual-factor admin public detail on server and client, and admin notification recipient isolation stay on this
  branch until the owner approves the merge. `master` stays unchanged. B3a is catalog reads
  plus ADM-3a import CLI. B3b-1
  is catalog writes without uploads or ADM-3b, plus the D165 category-review follow-up.
  B3b-2 has not started.
- `artifacts/` screenshots/logs are local verification files, not app assets. Superseded 2026-12-24
  sections are archived in [docs/archive/handoff-2026-12-24.md](archive/handoff-2026-12-24.md).

## What the app is and its stack

Persian RTL appointment booking for customers, owners, staff, admins; mobile-first customer app, separate desktop admin; light/dark, Jalali dates, mock persistence, typed API clients.
Stack: React 19, TypeScript strict, Vite 7, Tailwind CSS 4, React Router 7, Radix UI, Tabler icons, Capacitor 8, Vitest, ESLint. No Nuxt/Vue in this repo (D1).
B1–B3a server lives in `server/` (NestJS, Prisma 6, PostgreSQL 16, Redis 7). Auth, sessions and
`GET/PATCH /me` are in B2. B3a adds catalog reads. B3b-1 adds catalog writes, approval and
approved category review (D165).
Booking endpoints start in B4.
B0 design docs: [backend-rules.md](backend-rules.md), [backend/schema.md](backend/schema.md), [backend/api.md](backend/api.md).

## Run, test, build, and deploy

```sh
npm ci
npm run dev          # mock mode; Vite prints the local URL
docker compose up -d
copy .env.example .env   # repo root; the API loads this in dev; real env vars win. NODE_ENV must be development, test, or production. Seed users only with SEED_DEV_USERS=1. Do not keep a second server/.env.
npm ci --prefix server
npx prisma generate         # from server/; CLI reads repo-root `.env` (D166)
npx prisma migrate deploy   # from server/
npm run dev:server   # Nest API on :3000; GET /api/health
npm run dev:api      # API mode; Vite proxies /api to 127.0.0.1:3000
npx tsc --noEmit
npx eslint .
npx vitest run
npm run test:server
npm run build:preview
npm run preview      # serve a previous build
```

Builds: `npm run build` (API), `npm run build:myket`, `npm run build:bazaar` (API-family store builds), `npm run cap:sync` (mock bundle + Capacitor sync), `npm run build:android` (needs JDK/Android SDK). No native APK/store package was produced here. Vercel (`vercel.json`) uses `build:preview` — intentionally mock mode, not a real deployment.

## Mock and local API test accounts

OTP `1234` for mock logins and for local API when `DEV_FIXED_OTP=1`. Test-only; never for
production, real SMS, or store reviewer accounts.

| Role | Phone | Extra credential | Identity |
|---|---|---|---|
| Guest/new user | Any valid unused mock phone, e.g. `09121234567` | OTP `1234` | Post-OTP customer details; owner registration is separate |
| Customer | `09120000001` | — | `customer-ali`, Tehran |
| Business owner | `09120000002` | — | `owner-aria`, `aria-beauty` |
| Staff | `09120000003` | — | `staff-aria`; staff record `staff-ali` |
| Admin | `09120000004` | Password `admin-test` + OTP `1234` | `admin-1`; dual-factor admin login |

## Verification actually rerun (2027-01-02)

- `tsc --noEmit` PASS (frontend); server `npx tsc -p tsconfig.json --noEmit` PASS; `vitest run` PASS (54 files, 247 tests); `build:preview` PASS; `git diff --check` PASS.
- `eslint .` PASS: 0 problems (0 errors, 0 warnings).
- Server `npx tsc -p tsconfig.json --noEmit` PASS; `npm run test:server` PASS (7 files, 61 tests) with repo-root `.env` present, including B3b-1 ownership, forbidden fields, approval visibility, suspension hide, service disable, active-only counts, concurrent 409, service caps, category review, pending-claim 409, booking-mode public street-address hiding, OTP-only admin public projection, dual-factor admin exact address, same-business staff exact address with manage documents omitted, admin notification recipient isolation, and fail-closed env tests isolated from the real `.env`.
- Live `:3000` repro: OTP login as `09120000004` without `POST /api/auth/admin/login` returned `role=admin` and `adminAuthenticated=false`; `GET /api/businesses/aria-beauty` stayed public (`address` `تهران، شریعتی`, no phone/`addressText`/`mapPin`/`lat`/`lng`); `/api/admin/notifications` and `/manage` returned 403. Dual-factor admin login then returned the exact address.
- Client/mock `projectBusinessPrivacy`: OTP-only admin (`adminAuthenticated` not true) matches the anonymous public booking projection; dual-factor admin still receives full contact. Owner and same-business staff stay full.
- Prisma `migrate status` and schema load succeeded from `server/` using only the repo-root `.env` after `server/prisma.config.ts` (D166). Local run steps: `README.md`.
- B3b-1 `dev:api` browser on `:5173`: owner `09120000002` saved Aria settings and created/disabled «خدمت آزمایشی B3b». Pending `admin-business-01` stayed publicly unavailable. Admin `09120000004` / `admin-test` / `1234` listed businesses; approving «مجموعه ورزشی رویال» made `/business/admin-business-23` visible; suspending it hid the page again. Mock home and Aria detail on `:5174` still rendered. Owner `/business` still retries because `GET /dashboard` is unimplemented. Registration POST was covered by server tests, not a fresh browser create. Mode GET on settings still retries (later phase).
- D165 mock browser on `:5174`: owner `09120000002` requested a category change; public Aria stayed «خدمات زیبایی و آرایشی». Admin saw the central notification with unread mark; reject without a reason stayed disabled; reject with a reason kept the old public category and the owner saw the rejected banner. A later request was approved and public Aria showed the new category. Admin then restored «خدمات زیبایی و آرایشی». API-mode category review was covered by server tests, not a second browser pass.
- Mock/local results only — not real payments, publication, legal, store-account, SMS, or device verification. Full 19-item browser re-acceptance: backlog P0.2.

## Known bugs, unverified areas, and open decisions

- Favorites equal 112px card-photo measurement (360/390/470px) still unverified (Home/Search verified).
- API/Myket/Bazaar artifact and credential scans not rerun for this handoff; only the mock preview build passed.
- Literal black header color not implemented (current `#15113A` text token, not `#000000`). See OQ-25.
- Not done: B3b-2 uploads and ADM-3b, booking/payment APIs, remaining authorization (OQ-23), payments/refunds/settlement, push/FCM, physical-device verification, store publication, legal deployment/account lifecycle. OQ-17 package contents undecided; OQ-10/OQ-11 push/device open.
- Web session is an HttpOnly cookie with CSRF. Production web and API are same-origin with `SameSite=Lax` (D159). Android token storage is implemented; physical-device login was not verified. Pay redirect is D150 and lands in B5. See [backend/api.md](backend/api.md).
- Local `dev:api` booking, schedule, staff, finance, owner dashboard and remaining admin pages still call unimplemented domain routes (B3b-2/B4+). Home, search, business detail, locations, owner registration/settings/services, admin business approval and category-change review use the B3a/B3b-1 catalog. Auth and profile identity/logout remain the B2 client scope. File fields on registration/settings are ignored until uploads land. Catalog seed on server start can restore seeded business rows. Push delivery of stored notifications stays B6.
- A ~150KB JSON `PATCH` currently returns 413. B3b-2 must handle upload-sized bodies; do not raise the JSON limit in B3b-1.
- Old browser reports/screenshots do not substitute for rerunning checks after future code changes.

## Product rules that must never be broken

Follow `docs/booking-rules.md` and `docs/data-model.md`: integer Toman; immutable snapshots; cancellation/refund percentages from admin policy + booking snapshots; business cancellation refunds 100% of the deposit; commission is deposit-only with proportional reversal; **referral coupon bookings are the scoped D138 exception — the customer pays deposit minus discount and refunds follow the amount actually paid, while the business share stays on the full deposit**; staff own-scope only; mock enforcement is not server enforcement (OQ-23); booking-mode contact/exact-location privacy; mock accounts/money are test-only.

## How I work

Reply in Persian, keep replies short, and ask only about money, refunds, permissions, user data/privacy, or costly-to-reverse changes. Otherwise choose a sensible default, record it in `docs/decisions.md`, and continue. Ask all questions once at the start of a phase.
