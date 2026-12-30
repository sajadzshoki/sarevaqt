# Architecture

## Folder map (current structure; historical notes marked)

```
docs/                      features, roadmap, progress, decisions, open-questions,
                           architecture, data-model, booking-rules, rules, design-system,
                           backend-rules, backend/schema, backend/api,
                           handoff.md, backlog.md, launch/review checklists
                           reference/baseline/  visual baseline (3 screens × 2 themes)
server/                    NestJS API (health, auth/sessions, `/me`, catalog reads, Prisma, Redis)
src/
  styles/tokens.css        design tokens (raw values live only here)
  i18n/fa.json             every UI string; i18n/index.ts exports typed t()
  mocks/                   API-shaped JSON, scenarios, persistence and dev fixtures
  types/                   shared entity types (from data-model.md)
  assets/media/**          images, addressed by API-style paths in the data
  assets/loader.svg        reserved spinner loading asset (D151); not wired yet
  lib/                     format (Jalali/money/digits), media, chart, motion, hooks
  components/base/         shared UI components and foundation states (the approved look)
  components/dev/          lazy dev panel and `/dev/ui` UI-kit gallery (mock/dev modes only)
  screens/                 route screens for Home, Business, Search, profile, management and admin
  layouts/                 app shell, also used by route loading/error fallbacks
  services/<domain>/       typed interfaces + mock/ and api/ implementations
  composables/             React resources, providers and hooks that call services
  App.tsx                  shell: providers, theme, routing and transitions
  main.tsx                 entry
```

Current routes live in `screens/` and `layouts/`. The old `pages/` and `middleware/` folder notes are
historical only; route guards are in `ProtectedLayout`, service guards, and the router setup.

Pages and components never import JSON or call `fetch`; they call composables, composables call
`services/<domain>` interfaces, and the runtime mode picks the `mock` or `api` implementation.

## Layouts

| Layout | Used by | Shape |
|---|---|---|
| `app` | customer, business, staff views | mobile-first column, max width 470px (`--container-app`), header, scrolling content, floating bottom nav, safe areas |
| `auth` | login, OTP | single centred column, one primary action |
| `admin` | `/admin/**` | desktop-first (1280+, usable at 768), sidebar on the right, page header, data tables; same tokens, denser, flat, no glass |

## Roles and route access

| Role | Routes | Guard |
|---|---|---|
| guest | `/`, `/search`, `/business/:id`, `/profile/content/:slug`, `/auth/*` | public content; protected actions redirect to login |
| customer | public routes + `/appointments`, `/profile`, `/profile/favorites`, `/profile/reviews`, `/profile/offers`, `/profile/location`, `/profile/support`, `/settings` | auth; own data and campaign redemption checks |
| business owner | `/business`, `/business/new`, `/business/:id/manage/*` | auth + role/ownership/approval |
| staff | limited `/business/:id/manage/*` (own appointments/schedule and read-only catalog) | auth + role=staff + own staff record |
| admin | `/admin/*` (desktop layout), including content/support/campaigns/packages | OTP + password + `adminAuthenticated` |

Filters, tabs and pagination live in the URL; shared session/role/city state uses React context (D15),
not a state library. Unknown routes redirect to `/` rather than providing a dedicated 404 page.

## Data layer

```
page → composable → Service interface (services/<domain>) → mock impl | api impl
                                                 ↓
                              mock writes persist in localStorage, resettable
```

- Each domain (`auth`, `session`, `home`, `businesses`, `discovery`, `bookings`, `dashboard`,
  `reviews`, `favorites`, `locations`, `content`, `feedback`, `releases`, `business-mode`,
  `management`, `staff-invitations`, `admin`, `campaigns`, `packages`) has typed service contracts
  with mock and API implementations selected by the Vite alias.
- API implementations share `src/services/http.ts` (base URL, credentials, CSRF, Android Bearer,
  error codes). `npm run dev:api` proxies `/api` to the local Nest server. B2 serves auth and `/me`.
  Production web and API are same-origin (`/api` behind a reverse proxy) with `SameSite=Lax` cookies (D159).
- Mock data is realistic Persian JSON shaped like the future API: stable ids, ISO 8601 dates
  relative to today, edge cases included, money as integer Toman.
- The mock scenario store supports normal, empty, error and slow-network cases through test setup;
  the reduced dev drawer does not expose scenario controls.

## Modes (runtime config, never by editing code)

| Script | Data | Dev panel |
|---|---|---|
| `dev` | mock | on |
| `dev:api` | api | on |
| `build:preview` | mock | on (Vercel preview and phone testing) |
| `build` | api | off |
| `build:myket` / `build:bazaar` | api + store config | off |

Vite aliases the exact `@/services/impl` specifier to `impl/mock.ts` or `impl/api.ts` from the
mode; `impl.ts` is the typecheck/production fallback. Default `vite` development also uses mock.
The API-family Vite config selects the API implementation and disables the dev panel/UI gallery;
the API-production transform substitutes a base-only `fa.json` module, while mock/preview keeps the
complete typed message set. Historical bundle scans were **not rerun for this handoff**, so do not
claim current API/Myket/Bazaar artifact or credential-scan verification. `vercel.json` deliberately
runs `build:preview`, so a Vercel deployment is mock mode with an SPA fallback, not a real API deployment.

## Dev panel

`components/dev/DevPanel.tsx` is a collapsible drawer at the screen edge, visually separate from
the app and lazy loaded. It keeps the old screen-shortcut accessible names for the baseline tool.

- switch among customer, business owner, staff and admin; pick a mock test user
- toggle light/dark theme
- simulate a store platform and installed version code for release-update tests

The current drawer does **not** expose route jumping, data scenarios, reset, custom time, or
booking/notification/payment simulations. Those were historical controls; the mock scenario store
and tests still exist, but are not available from this reduced drawer. Notification delivery and
server-side event delivery remain open product work.

## Notifications (local mock implementation; real push is open)

The current mock implements a central event-driven local inbox: an **event** (for example
`booking.created`) maps to a template and recipients, with read/unread controls and recipient scoping
(NOT-1..3). Real FCM/push delivery, permission handling, and server-side event delivery are not
implemented; see OQ-10 and the backlog.

## Object storage (D162; implement in B3b)

Uploaded files do not live in Postgres or as data URLs. The Nest server talks to S3-compatible
storage through one `ObjectStorage` interface. Endpoint, access keys and bucket names come from
env, so local SeaweedFS and a later production provider stay swappable. Mock mode may
keep local preview data URLs; the real API stores keys.

| Bucket | Contents | Access |
|---|---|---|
| public | logos, covers, gallery, avatars, category images | public read; API builds the URL from the key |
| private | business licenses, receipts | permission check, then a 5-minute signed GET URL |

The server validates real type and size, re-encodes images, strips EXIF, and writes random names.
Replaced objects are deleted after the new key is committed. Object storage is part of B7 backups.
