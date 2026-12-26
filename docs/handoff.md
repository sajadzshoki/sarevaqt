# Handoff — Sar Vaght

Audit date: 2026-12-24. This file is the current handoff. Older progress entries, screenshots, and PASS reports are historical unless they are explicitly revalidated here.

## Current revision

- Branch: `arena/6d08b040-sarevaqt`.
- Commit reference: current `HEAD` on that branch (`git rev-parse HEAD`); the literal pushed hash is
  reported with this delivery because a commit cannot embed its own hash. Audited base: `04661e39ea40e18f07a4e53367e7cadee322d3c7`.
- Only this session branch is used. Generated screenshots/logs under `artifacts/` are local verification files, not committed app assets.
- No app code was changed during this handoff audit; pre-existing app-code edits are preserved and included in the delivery commit.

## What the app is and its stack

Sar Vaght is a Persian, RTL appointment-booking app for customers, business owners, staff, and platform admins. The customer/owner/staff UI is mobile-first; the admin is a separate desktop layout. It supports light/dark themes, Jalali dates, mock persistence, and typed API clients.

Stack: React 19, TypeScript strict, Vite 7, Tailwind CSS 4, React Router 7, Radix UI, Tabler icons, Capacitor 8, Vitest, and ESLint. There is no Nuxt/Vue application in this repository; D1 keeps the existing React stack.

## Run, test, build, and deploy

```sh
npm ci
npm run dev          # mock mode; Vite prints the local URL
npm run dev:api      # API mode; an API server must be supplied separately
npx tsc --noEmit
npx eslint .         # currently fails; see verification below
npx vitest run
npm run build:preview
npm run preview      # serve a previous build
```

Builds: `npm run build` uses API services; `npm run build:myket` and `npm run build:bazaar` are API-family store builds. `npm run cap:sync` builds the mock web bundle and syncs Capacitor; `npm run build:android` creates a debug Android build and additionally needs JDK/Android SDK. No native APK or store package was produced in this handoff.

Vercel is configured in `vercel.json` with `npm run build:preview`, `dist`, and an SPA rewrite to `index.html`. Thus the Vercel preview is intentionally **mock mode**, not a real backend deployment. No deployment was performed here.

## Mock test accounts (mock only)

All mock OTP codes are `1234`. These credentials are only for local mock mode (including dev-panel test-user switching) and must never be added to a real API or store reviewer account.

| Role | Phone | Extra credential | Identity |
|---|---|---|---|
| Guest/new user | Any valid unused mock phone, e.g. `09121234567` | OTP `1234` | Post-OTP customer details; owner registration is separate |
| Customer | `09120000001` | — | `customer-ali`, Tehran |
| Business owner | `09120000002` | — | `owner-aria`, `aria-beauty` |
| Staff | `09120000003` | — | `staff-aria`; staff record `staff-ali` |
| Admin | `09120000004` | Password `admin-test` + OTP `1234` | `admin-1`; dual-factor admin login |

## Change-request status

| Request | Status | Current basis / remaining boundary |
|---|---|---|
| 19-point UI polish (items 1–19) | **Done and verified in mock browser** | Corrected current script produced 44 captures at 390px in light/dark; see `docs/ui-polish-19.md`. Full ESLint is still red. |
| BottomNav, More destinations, role navigation | **Done and verified in mock browser** | 26 current records plus 3 role scenarios; packages/settings remain under More. |
| Equal business-card photo heights | **Partial / verified on Home and Search** | 112px photos checked on Home/Search at 360/390/470px; equivalent Favorites measurement is still open. |
| Purple active «بیشتر» and nav readability blur | **Done and verified in mock browser** | Primary/purple active state and 8px backdrop blur checked in both themes. |
| Home hero accent, static header, standalone brand removal | **Done and verified in mock browser** | Current static-header check passed in both themes; D105 animation is superseded. |
| Literal black header wordmark | **Partial / open decision** | Current light wordmark uses `text` (`#15113A`), not pure black; see OQ-25. |
| Earlier B–D UI audit and A–G follow-ups | **Partial / historical verification** | Mock implementation exists; old phase reports are not current proof. Current 19-item and nav checks are the fresh evidence. |
| Content, support, feedback, categories, releases/admin | **Partial** | Mock/API clients and UI exist; real backend, moderation completion, and public deployment remain open. |
| Real backend/API and server-side privacy | **Not started** | OQ-23; client projections are not server enforcement. |
| Real payments, refunds, and external settlement | **Not started** | Mock ledger/payment simulations only; no gateway or money movement. |
| Push/FCM and real notification permissions | **Not started** | Local event-driven inbox only. |
| Physical Android/PWA and store publication | **Partial readiness; not verified/published** | Manifest/Capacitor config exists; device, signed build, accounts, and store review remain. |
| Legal/public deployment and account-data lifecycle | **Partial / not started** | See `docs/launch-checklist.md` and backlog; no public legal deployment or account deletion flow. |

## Verification actually run for this handoff

- `npx tsc --noEmit` — **PASS**.
- `npx eslint .` — **FAIL (exit 1): 536 problems, 533 errors, 3 warnings**. Changed TS/TSX files alone: **177 problems, 176 errors, 1 warning** across 55 files; the changed-file failures are concentrated in legacy/admin files.
- `npx vitest run` — **PASS: 43 test files, 168 tests**.
- `npm run build:preview` — **PASS** (Vite 7.3.7, mock single-file bundle).
- `git diff --check` — **PASS**.
- Fresh mock browser checks: 44 current UI captures, 26 BottomNav records, 2 nav-blur themes, 2 static-header themes, and 3 role scenarios passed. The original `artifacts/ui-polish-19/capture.cjs` is stale at its hero selector; `capture-current.cjs` is the current local check.

These are mock/browser results, not real backend, payment, publication, legal, store-account, or physical-device verification.

## Known bugs, unverified areas, and open decisions

- Full ESLint is not clean; `OtpScreen.tsx` also has a React ref-during-render lint error and hook warnings.
- Equal 112px card-photo coverage is verified on Home/Search, but Favorites still needs the same measurement at 360/390/470px.
- API/Myket/Bazaar artifact and credential scans were not rerun for this handoff; only the mock preview build passed.
- Category presentation conflicts across requests: current Home uses a neutral four-column grid, while older docs request image-backed tiles/a horizontal carousel. See OQ-24.
- The requested literal black header color is not implemented; current color is the theme text token. See OQ-25.
- Real API payloads/authorization, transaction atomicity, payment reconciliation, push, physical-device behavior, store review, legal acceptance, and public URLs are unverified.
- OQ-17 package contents and price/duration matrix remain undecided.
- Old browser reports and screenshots are not a substitute for rerunning checks after future code changes. `progress.md` also contains future-dated 2026-12-26 notes, explicitly marked unverified.

## Product rules that must never be broken

Follow `docs/booking-rules.md` and `docs/data-model.md`: integer Toman; only the aggregate deposit is paid online; snapshots are immutable; cancellation/refund percentages come from admin policy and booking snapshots; business cancellation refunds 100% of the deposit; commission is deposit-only with proportional reversal; staff see/write only their own bookings/schedule; mock services enforce owner/admin/staff scope (real server enforcement remains OQ-23); booking-mode contact/exact-location data is private unless authorized; mock accounts and money are test-only and must never be treated as real credentials or payment data.

## How I work

Reply in Persian, keep replies short, and ask only about money, refunds, permissions, user data/privacy, or costly-to-reverse changes. Otherwise choose a sensible default, record it in `docs/decisions.md`, and continue. Ask all questions once at the start of a phase.
