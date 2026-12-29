# Open questions

Anything undecided. Never invent product rules — put them here and ask. Newest on top.
Anything with a **proposed default** is waiting for a yes/no before the phase that needs it.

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

## Resolved

Resolved questions are archived in [docs/archive/open-questions-resolved.md](archive/open-questions-resolved.md), including OQ-24 (closed 2026-12-28: image-backed category tiles are the chosen presentation).
