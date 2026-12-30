# Open questions

Anything undecided. Never invent product rules — put them here and ask. Newest on top.
Anything with a **proposed default** is waiting for a yes/no before the phase that needs it.

- **OQ-26 — Production object-storage provider (D162).** Files will live in S3-compatible
  storage. MinIO community edition is archived. Local-dev is SeaweedFS (owner, 2026-12-30).
  Production provider is deferred until near deploy; ask again then. Do not pick one in B3b.
- **OQ-25 — Literal black Home header wordmark.** The current light header uses `text` (`#15113A`),
  not pure black. Confirm whether the earlier black-color request means literal `#000000` or the
  existing dark-navy text token; the header must remain static.
- **OQ-23 — Real API-server discovery and privacy enforcement.** The mock and frontend API clients
  implement the CUS-29 filter contract and D63 public projections, but the real server must apply
  the same filtering, authorization and persistence rules itself. The client projection is only a
  defense-in-depth measure and is not a substitute for server-side enforcement. B3a applies
  discovery filters and D63/D69 projections on catalog reads; remaining domains stay open.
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

- **B0-Q1 — Payment gateway.** Closed 2026-12-29: Zarinpal, with a local Dev/test simulator (D148).
- **B0-Q2 — Pay contract.** Closed 2026-12-29: B5 `pay` returns the Zarinpal or Dev simulator URL; the gateway callback hits the server, which verifies then redirects to the web app or an Android deep link; the client never trusts redirect params and reads status from the server; a pending payment with no callback is still re-checked by the server (D150). Build in B5.
- **B0-Q3 — Payment succeeds after the hold expired.** Closed 2026-12-29: do not confirm; refund the paid amount in full (D148).
- **B0-Q4 — List pagination.** Closed 2026-12-29: keep current full-array payloads through B6; discovery stays paginated (D148).
- **B0-Q5 — Package sale money.** Closed 2026-12-29: admin assignment without a real charge until OQ-17 and a live gateway (D148).
