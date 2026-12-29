# Handoff — Sar Vaght

Updated 2026-12-28 (documentation cleanup; gate numbers rerun this date). This is the current
handoff; older reports/screenshots are historical unless revalidated here.

## Current revision

- Branch: `arena/13b8e0c2-sarevaqt` (`git rev-parse HEAD` for the literal hash); base `master` merge `4ebc287`.
- `artifacts/` screenshots/logs are local verification files, not app assets. Superseded 2026-12-24
  sections are archived in [docs/archive/handoff-2026-12-24.md](archive/handoff-2026-12-24.md).

## What the app is and its stack

Persian RTL appointment booking for customers, owners, staff, admins; mobile-first customer app, separate desktop admin; light/dark, Jalali dates, mock persistence, typed API clients.
Stack: React 19, TypeScript strict, Vite 7, Tailwind CSS 4, React Router 7, Radix UI, Tabler icons, Capacitor 8, Vitest, ESLint. No Nuxt/Vue in this repo (D1).

## Run, test, build, and deploy

```sh
npm ci
npm run dev          # mock mode; Vite prints the local URL
npm run dev:api      # API mode; an API server must be supplied separately
npx tsc --noEmit
npx eslint .         # currently FAILS: 639 problems (see Verification)
npx vitest run
npm run build:preview
npm run preview      # serve a previous build
```

Builds: `npm run build` (API), `npm run build:myket`, `npm run build:bazaar` (API-family store builds), `npm run cap:sync` (mock bundle + Capacitor sync), `npm run build:android` (needs JDK/Android SDK). No native APK/store package was produced here. Vercel (`vercel.json`) uses `build:preview` — intentionally mock mode, not a real deployment.

## Mock test accounts (mock only)

OTP `1234` for all mock logins; test-only, never for real API/store reviewer accounts.

| Role | Phone | Extra credential | Identity |
|---|---|---|---|
| Guest/new user | Any valid unused mock phone, e.g. `09121234567` | OTP `1234` | Post-OTP customer details; owner registration is separate |
| Customer | `09120000001` | — | `customer-ali`, Tehran |
| Business owner | `09120000002` | — | `owner-aria`, `aria-beauty` |
| Staff | `09120000003` | — | `staff-aria`; staff record `staff-ali` |
| Admin | `09120000004` | Password `admin-test` + OTP `1234` | `admin-1`; dual-factor admin login |

## Verification actually rerun (2026-12-28)

- `tsc --noEmit` PASS; `vitest run` PASS (47 files, 206 tests); `build:preview` PASS; `git diff --check` PASS.
- `eslint .` FAIL: 639 problems (636 errors, 3 warnings) — pre-existing debt (backlog P0.1), incl. `OtpScreen.tsx` ref/hook issues.
- Mock/local results only — not real backend, payment, publication, legal, store-account, or device verification. Browser re-acceptance after changes: backlog P0.2.

## Known bugs, unverified areas, and open decisions

- Full ESLint is not clean (639 problems, 2026-12-28 rerun).
- Favorites equal 112px card-photo measurement (360/390/470px) still unverified (Home/Search verified).
- API/Myket/Bazaar artifact and credential scans not rerun for this handoff; only the mock preview build passed.
- Literal black header color not implemented (current `#15113A` text token, not `#000000`). See OQ-25.
- Not done: real API server/authorization/persistence (OQ-23), payments/refunds/settlement, push/FCM, physical-device verification, store publication, legal deployment/account lifecycle. OQ-17 package contents undecided; OQ-10/OQ-11 push/device open.
- Old browser reports/screenshots do not substitute for rerunning checks after future code changes.

## Product rules that must never be broken

Follow `docs/booking-rules.md` and `docs/data-model.md`: integer Toman; immutable snapshots; cancellation/refund percentages from admin policy + booking snapshots; business cancellation refunds 100% of the deposit; commission is deposit-only with proportional reversal; **referral coupon bookings are the scoped D138 exception — the customer pays deposit minus discount and refunds follow the amount actually paid, while the business share stays on the full deposit**; staff own-scope only; mock enforcement is not server enforcement (OQ-23); booking-mode contact/exact-location privacy; mock accounts/money are test-only.

## How I work

Reply in Persian, keep replies short, and ask only about money, refunds, permissions, user data/privacy, or costly-to-reverse changes. Otherwise choose a sensible default, record it in `docs/decisions.md`, and continue. Ask all questions once at the start of a phase.
