# Architecture

## Folder map (current, and later phases)

```
docs/                      features, roadmap, progress, decisions, open-questions,
                           architecture, data-model, booking-rules, rules, design-system
                           reference/baseline/  visual baseline (3 screens × 2 themes)
src/
  styles/tokens.css        design tokens (raw values live only here)
  i18n/fa.json             every UI string; i18n/index.ts exports typed t()
  mocks/                   API-shaped JSON, scenarios, persistence and dev fixtures
  types/                   shared entity types (from data-model.md)
  assets/media/**          images, addressed by API-style paths in the data
  lib/                     format (Jalali/money/digits), media, chart, motion, hooks
  components/base/         shared UI components and foundation states (the approved look)
  components/dev/          lazy dev panel and `/dev/ui` UI-kit gallery (mock/dev modes only)
  screens/                 HomeScreen, BusinessScreen, ManageScreen (compose only)
  layouts/                 app shell, also used by route loading/error fallbacks
  services/<domain>/       typed interfaces + mock/ and api/ implementations
  composables/             React resources, providers and hooks that call services
  App.tsx                  shell: providers, theme, routing and transitions
  main.tsx                 entry
Later phases add:
  pages/                   route components (screens rename/move here when routing lands)
  middleware/              route guards (auth, role) — React: router guards/loaders
```

Pages and components never import JSON or call `fetch`; they call composables, composables call
`services/<domain>` interfaces, and the runtime mode picks the `mock` or `api` implementation.

## Layouts

| Layout | Used by | Shape |
|---|---|---|
| `app` | customer, business, staff views | mobile-first column, max width 430px, header, scrolling content, floating bottom nav, safe areas |
| `auth` | login, OTP | single centred column, one primary action |
| `admin` | `/admin/**` | desktop-first (1280+, usable at 768), sidebar on the right, page header, data tables; same tokens, denser, flat, no glass |

## Roles and route access

| Role | Routes | Guard |
|---|---|---|
| guest | `/`, `/search`, `/business/:id`, `/auth/*` | none |
| customer | above + `/appointments`, `/favorites`, `/profile`, `/profile/offers` | auth + customer for campaign redemption |
| business owner | `/business/*` management (services, schedule, staff, today, finance, packages) | auth + role/ownership |
| staff | limited `/business/:id/manage/schedule` (own schedule), own appointments and read-only service catalog | auth + role=staff + own staff record |
| admin | `/admin/*` (desktop layout), including campaigns/packages | OTP + password + `adminAuthenticated` |

Filters, tabs and pagination live in the URL; Pinia-equivalent state is only session, role and
selected city (D12, rules.md §13).

## Data layer

```
page → composable → Service interface (services/<domain>) → mock impl | api impl
                                                 ↓
                              mock writes persist in localStorage, resettable
```

- Each domain (`auth`, `businesses`, `bookings`, `reviews`, `locations`, `notifications`,
  `finance`, `campaigns`, `packages`) has one interface, a mock and an api implementation.
- Mock data is realistic Persian JSON shaped like the future API: stable ids, ISO 8601 dates
  relative to today, edge cases included, money as integer Toman.
- Scenarios (normal, empty, error, slow network) are chosen in the dev panel and applied by the
  mock implementation.

## Modes (runtime config, never by editing code)

| Script | Data | Dev panel |
|---|---|---|
| `dev` | mock | on |
| `dev:api` | api | on |
| `build:preview` | mock | on (testing on a real phone) |
| `build` | api | off |

Vite aliases the exact `@/services/impl` specifier to `impl/mock.ts` or `impl/api.ts` from the
mode; `impl.ts` is the typecheck/production fallback. Default `vite` development also uses mock.
In `build`, mocks, the dev panel, the UI gallery and their dev-only `preview`/`dev`/`devUi`
messages must not appear in the bundle — verified by inspecting `dist/` after the modes step.
The API-production Vite transform substitutes a base-only `fa.json` module; mock and preview
builds keep the complete typed message set.

## Dev panel (Phase 1, replaces the floating preview control)

`components/dev/DevPanel.tsx` is a collapsible drawer at the screen edge, visually separate from
the app and lazy loaded. It keeps the old screen-shortcut accessible names for the baseline tool.

- switch role: guest, customer, business owner, staff, admin; pick a test user
- theme and selected city
- data scenario: normal, empty, error, slow network
- reset mock data
- jump to any route
- simulate: new booking notification, payment success/failure, custom "now" time (Tehran)

Scenario changes and custom time reload the resource caches. Payment simulations only set the local
mock payment outcome; booking payment/cancellation paths write the D48 ledger. Notification delivery
and its event-driven product flow remain Phase 7 design work.

## Notifications (design, built in Phase 7)

Central, event-driven: an **event** (e.g. `booking.created`) maps to a **template** and
**recipients** (roles/users); adding a notification for a new event is a definition only (NOT-3).
