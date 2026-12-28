# Archived: 19-point UI polish (acceptance checklist, 2026-12-24)

> Moved here on 2026-12-28 during the Phase 2 documentation cleanup; the pass is finished and
> recorded in decisions/progress history. Agents do not read `docs/archive/` unless asked.

---

# 19-point UI polish

**Date:** 2026-12-24
**Scope:** Front-end presentation and interaction changes only. Existing backend, payment,
publication, legal-deployment, store-account, and physical-device boundaries remain unchanged.

This is the acceptance checklist for the requested 19-item pass. Verification is mock-browser scope;
screenshots and reports under `artifacts/` are local, untracked verification artifacts, not app assets.

## Acceptance checklist

1. **Home hero:** keep «سر وقت» together on one line and render it in orange.
2. **Input placeholders:** use concrete examples rather than repeating field titles.
3. **Business management home:** dimensional, lively quick-access cards.
4. **Staff page:** cards with phone numbers and an add button; a card opens details with bookings, income, and information.
5. **Business search:** returning from detail preserves scroll position and filters.
6. **Business bottom navigation:** no packages item; packages remain reachable from the dashboard/More.
7. **Home category cards:** identical, color-free, slightly smaller grid cards.
8. **Login:** code/password tabs are flex rows containing icon and text.
9. **OTP boxes:** no oversized placeholders; empty or a small muted `0`.
10. **Profile → App → Theme:** the row toggles the theme.
11. **Logout:** filled red button and confirmation modal; confirm is red and section content remains mounted.
12. **Business cards:** smaller logo aligned with the title row only.
13. **Home:** mixed section types/order rather than a monotonous page.
14. **Profile:** a user's business entry appears above the App section.
15. **Profile → Support:** admin-managed FAQ and support phone.
16. **About the business:** textarea in settings and creation.
17. **Favorites:** two-column business-card grid.
18. **Business cards:** truncated services and open/closed state.
19. **Error state:** shared error state is horizontally centered.

## Current verification (2026-12-24)

A corrected current script, `artifacts/ui-polish-19/capture-current.cjs`, completed **44 captures** at
**390×844px in light and dark themes**. The original `capture.cjs` is stale at its hero selector and
exits before the matrix; its old `records.json` is not current acceptance evidence. Current captures
are under `artifacts/ui-polish-19/current/`.

| # | Current result | Current capture(s) |
|---|---|---|
| 1 | **PASS** | `current/01-home-hero-{light,dark}.png` — nowrap and orange accent |
| 2 | **PASS** | `current/02-example-placeholders-{light,dark}.png` — examples, not repeated labels |
| 3 | **PASS** | `current/03-quick-access-{light,dark}.png` — gradients and shadows |
| 4 | **PASS** | `current/04-staff-{list,detail}-{light,dark}.png` — phones, add, bookings/income/details |
| 5 | **PASS** | `current/05-search-return-{light,dark}.png` — filters and scroll preserved |
| 6 | **PASS** | `current/06-dashboard-packages-{light,dark}.png` — no packages nav item; dashboard route works |
| 7 | **PASS** | `current/07-category-grid-{light,dark}.png` — nine neutral compact tiles |
| 8 | **PASS** | `current/08-login-tabs-{light,dark}.png` — icon+text flex rows |
| 9 | **PASS** | `current/09-otp-{light,dark}.png` — four small `0` placeholders |
| 10 | **PASS** | `current/10-profile-theme-row-{light,dark}.png` — toggle and persistence |
| 11 | **PASS** | `current/11-logout-modal-{light,dark}.png` — red actions and preserved profile |
| 12 | **PASS** | `current/12-business-card-logo-{light,dark}.png` — 24px title-aligned logo |
| 13 | **PASS** | `current/13-mixed-sections-{light,dark}.png` — mixed Home sections |
| 14 | **PASS** | `current/14-profile-business-order-{light,dark}.png` — business CTA before App |
| 15 | **PASS** | `current/15-support-{faq,admin}-{light,dark}.png` — mock phone/FAQ and admin editor |
| 16 | **PASS** | `current/16-about-{settings,create}-{light,dark}.png` — textareas |
| 17 | **PASS** | `current/17-favorites-grid-{light,dark}.png` — two-column grid |
| 18 | **PASS** | `current/18-business-card-services-open-{light,dark}.png` — two-line services and open state |
| 19 | **PASS** | `current/19-error-state-{light,dark}.png` — centered shared error card |

## Automated gates for this handoff

- `npx tsc --noEmit` — **PASS**.
- `npx vitest run` — **PASS: 43 test files / 168 tests**.
- `npm run build:preview` — **PASS**.
- `git diff --check` — **PASS**.
- `npx eslint .` — **FAIL: 536 problems (533 errors, 3 warnings)**. Changed TS/TSX files alone:
  **177 problems (176 errors, 1 warning)**. This is not a clean-lint claim.

The fixed 112px card-photo measurement was verified on Home/Search at 360/390/470px. The Favorites
grid capture does not establish equivalent equal-height coverage; that measurement remains in the backlog.

No real backend, payment, publication, legal, store-account, or physical-device verification is claimed.
