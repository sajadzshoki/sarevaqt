# Handoff — Sar Vaght

Updated 2026-12-30 (B2 auth hardening D159 on `backend/b2-auth`; B2 is not approved). This is the
current handoff; older reports/screenshots are historical unless revalidated here.

## Current revision

- Branch: `backend/b2-auth`, from `stage` (`c2473d2`, originally `backend/b1-foundation`).
  `master` stays unchanged. `stage` is the integration branch; a phase merges into `stage` only
  after owner approval. B2 is not approved and is not merged into `stage`.
- `artifacts/` screenshots/logs are local verification files, not app assets. Superseded 2026-12-24
  sections are archived in [docs/archive/handoff-2026-12-24.md](archive/handoff-2026-12-24.md).

## What the app is and its stack

Persian RTL appointment booking for customers, owners, staff, admins; mobile-first customer app, separate desktop admin; light/dark, Jalali dates, mock persistence, typed API clients.
Stack: React 19, TypeScript strict, Vite 7, Tailwind CSS 4, React Router 7, Radix UI, Tabler icons, Capacitor 8, Vitest, ESLint. No Nuxt/Vue in this repo (D1).
B1/B2 server lives in `server/` (NestJS, Prisma 6, PostgreSQL 16, Redis 7). Auth, sessions and
`GET/PATCH /me` are in B2. Catalog and booking endpoints start in B3.
B0 design docs: [backend-rules.md](backend-rules.md), [backend/schema.md](backend/schema.md), [backend/api.md](backend/api.md).

## Run, test, build, and deploy

```sh
npm ci
npm run dev          # mock mode; Vite prints the local URL
docker compose up -d
copy .env.example .env   # repo root; the API loads this in dev; real env vars win. NODE_ENV must be development, test, or production. Seed users only with SEED_DEV_USERS=1. Do not keep a second server/.env.
npm ci --prefix server
npx prisma generate         # from server/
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

## Verification actually rerun (2026-12-30)

- `tsc --noEmit` PASS (frontend); server `npx tsc -p tsconfig.json --noEmit` PASS; `vitest run` PASS (51 files, 236 tests); `build:preview` PASS; `git diff --check` PASS.
- `eslint .` PASS: 0 problems (0 errors, 0 warnings).
- `npm run test:server` PASS (4 files, 33 tests). D159 hardening and the last B2 fixes are covered by those tests. Live health/CORS from the earlier B2 run were not re-clicked in the browser after this hardening.
- Mock browser: OTP login `09120000001` / `1234` opened the customer profile.
- Mock browser after UI restore: customer appointments date+category share one row; exact-day calendar opens as a centred modal and filters the list. Owner home shows glass quick-access cards; services card opens `/business/aria-beauty/manage/services`. Staff home header is the business name, has no schedule shortcut card, and schedule remains on the staff bottom nav. Light and dark bottom nav use the restored glass face without the old halo.
- `dev:api` browser: OTP login set an HttpOnly `sid` cookie, profile showed the server user, a reload kept the session, name save persisted, logout returned to login. B2 `dev:api` flows were not re-clicked after this UI restore.
- Mock/local results only — not real payments, publication, legal, store-account, SMS, or device verification. Full 19-item browser re-acceptance: backlog P0.2.

## Known bugs, unverified areas, and open decisions

- Favorites equal 112px card-photo measurement (360/390/470px) still unverified (Home/Search verified).
- API/Myket/Bazaar artifact and credential scans not rerun for this handoff; only the mock preview build passed.
- Literal black header color not implemented (current `#15113A` text token, not `#000000`). See OQ-25.
- Not done: catalog/booking/payment APIs, remaining authorization (OQ-23), payments/refunds/settlement, push/FCM, physical-device verification, store publication, legal deployment/account lifecycle. OQ-17 package contents undecided; OQ-10/OQ-11 push/device open. B3 waits for owner approval of B2.
- Web session is an HttpOnly cookie with CSRF. Production web and API are same-origin with `SameSite=Lax` (D159). Android token storage is implemented; physical-device login was not verified. Pay redirect is D150 and lands in B5. See [backend/api.md](backend/api.md).
- Local `dev:api` home/search/booking still call unimplemented domain routes (B3+). Auth and profile identity/logout are the B2 client scope.
- Old browser reports/screenshots do not substitute for rerunning checks after future code changes.

## Product rules that must never be broken

Follow `docs/booking-rules.md` and `docs/data-model.md`: integer Toman; immutable snapshots; cancellation/refund percentages from admin policy + booking snapshots; business cancellation refunds 100% of the deposit; commission is deposit-only with proportional reversal; **referral coupon bookings are the scoped D138 exception — the customer pays deposit minus discount and refunds follow the amount actually paid, while the business share stays on the full deposit**; staff own-scope only; mock enforcement is not server enforcement (OQ-23); booking-mode contact/exact-location privacy; mock accounts/money are test-only.

## How I work

Reply in Persian, keep replies short, and ask only about money, refunds, permissions, user data/privacy, or costly-to-reverse changes. Otherwise choose a sensible default, record it in `docs/decisions.md`, and continue. Ask all questions once at the start of a phase.
