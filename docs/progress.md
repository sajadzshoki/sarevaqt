# Progress

**State (2026-12-28):** Mock front-end is implemented for the approved BIZ/ADM/FIN scope and the
Phase 7 front-end scope on branch `arena/13b8e0c2-sarevaqt`. Real API server, payments, push, store
publication and physical-device verification remain open (OQ-23, OQ-17, REL-2; see backlog/roadmap).

## Current gates (rerun 2026-12-28)

- `tsc --noEmit` PASS; Vitest PASS (47 files / 206 tests); `build:preview` PASS; `git diff --check` PASS.
- `eslint .` FAIL: 639 problems (636 errors, 3 warnings) — pre-existing debt, see backlog P0.1.

## Open gaps

- Full ESLint cleanup (backlog P0.1); browser re-acceptance after code changes (P0.2).
- OQ-25 literal black header; OQ-23 server-side enforcement; OQ-17 package contents; OQ-10/OQ-11 push/device.
- Favorites equal card-height measurement at 360/390/470px is still unverified.

## Recent changes

- 2026-12-28 — No bottom navigation on the user profile page (`/profile` left the customer tab paths; D139).
- 2026-12-28 — Avatar menu gains location/reviews/invite/support links + divider (D140); invite page hero
  illustration with flat `border-b` sections; Home hero headline in Pinar Bold at 32px.
- 2026-12-28 — Referral rewards (REF-2/REF-3, D138): platform-funded deposit coupons + subsidy ledger.

## History

Dated entries (2026-12-24 audit through 2026-12-28) are archived verbatim in
[docs/archive/progress-history.md](archive/progress-history.md). Older gate numbers there (e.g. 536 ESLint
problems, 168 tests) are historical snapshots, not current results.
