# سر وقت (Sar Vaght) — project rules

Read this before touching code. Visual and motion decisions live in [design-system.md](./design-system.md),
the scope in [features.md](./features.md), phase status in [progress.md](./progress.md).

## 1. Scope

The scope is [features.md](features.md) — not a fixed number of screens. Features are built phase
by phase per [roadmap.md](roadmap.md); a new or changed feature is written into features.md first.
The three finished screens (Home, Business Page, Business Management) are the approved visual
baseline (D1–D2). Later explicit corrections, including D106/D107, govern the current UI; do not
restyle unrelated areas or restore superseded header/category behavior.

## 2. Stack

React 19, TypeScript (strict), Vite 7, Tailwind CSS 4, `@tabler/icons-react`,
`@fontsource-variable/vazirmatn` (self-hosted). Decision D1: the existing stack stays; any exception
follows the question policy in §17 (replacing a library may be costly to reverse).
Kept portable: `src/styles/tokens.css`, `src/i18n/fa.json`, API-shaped data, one component per
file with props only; all motion is CSS.

## 3. Structure

```
src/
  styles/tokens.css      all design tokens (light + dark), keyframes, custom utilities
  i18n/fa.json           every UI string;  i18n/index.ts exports t(key, params)
  assets/media/**        images, addressed by the API-style path in the data
  lib/                   format.ts (digits, money, Jalali), media, chart, motion, hooks
  components/base/       shared components and UI-kit primitives (design-system.md §9, §11–§12)
  components/dev/        lazy dev panel and `/dev/ui` gallery (never in API production)
  components/<feature>/  feature components
  screens/               current route screens (old pages/ notes are historical)
  App.tsx                shell
Current additions: layouts/ (app, auth, admin), services/<domain>/ (+ mock|api), mocks/,
composables/, router/service guards in ProtectedLayout and services, types/
```

## 4. Language and direction

- Persian only, `lang="fa" dir="rtl"`.
- **No string literals in components.** UI copy comes from `t('…')`; content (names, services,
  categories, campaign text) comes from the data layer.
- Logical utilities only: `ms- me- ps- pe- start- end- text-start text-end border-s rounded-s-…`.
  Never `ml- mr- pl- pr- left- right-`.
- Transforms that follow the reading direction multiply by `--dir` (1 in LTR, −1 in RTL).
- Things that are physical on purpose: the three brand gradients, the income chart
  (time runs left → right), the curved photo edge on the management card, the cloud mask.

## 5. Styling

- Tailwind utilities that resolve to tokens. No hex, rgb, px, or arbitrary values (`[...]`) in
  components. If a value is missing, add a token in `tokens.css` and document it.
- Tokens are two layers (raw palette → semantic); dark under `[data-theme="dark"]`; system
  preference by default and persisted; Tailwind maps to the variables (Phase 1 adds the raw layer).
- Spacing and sizes use the 4px scale (`p-4` = 16px). One rhythm: 20 between sections, 12 between
  a title and its content, 8 between sibling rows and tiles.
- Radius: `rounded-sm|md|lg|xl|full` only, nested (inner = outer − padding).
- Shadows: `shadow-card|float|cta|raised` only. Three depth levels: background, cards, floating.
- Type: `text-hero|title|section|body|small|figure` only. Icons: `icon-sm|md|lg|xl` only.
- Theme switches on `<html data-theme="dark">`; components never branch on theme, tokens do.
- Minimum touch target 44px for anything pressable.
- Mobile-first. App column `max-w-app` (470px via `--container-app`). Must hold from 360px to 470px.
- Scrolling content ends with `pb-nav` or `pb-cta`; bars use `pb-safe` / `pt-safe`.

## 6. Components

- One component per file, typed props, no global state, no context unless two screens need it.
- Compose from `components/base` before writing new markup; repeated markup becomes a component.
- Photos go through `Photo` (fixed box, placeholder, fade-in). Never a bare `<img>` for content.
- New components that are not in the design system must match the existing ones and be added to
  design-system.md.
- No abstractions for things that are used once. No god components. No speculative abstractions.

## 7. Data layer

- Pages and components use composables; composables use typed service interfaces
  (`services/<domain>`). Each service has a `mock` and an `api` implementation selected by mode.
- **UI never imports JSON and never calls `fetch` directly.** Screens call composables; the old
  `src/data` imports are removed. Dev-only fixtures live behind the lazy dev-panel composable.
- Mock data: realistic Persian JSON shaped like the future API, stable ids, ISO 8601 dates
  relative to today, edge cases included. Mock writes persist in localStorage; reset through the
  mock store/test setup, not a control in the reduced dev drawer.
- Enums (`status`, amenity keys, category icon keys) map to labels/icons in the UI.
- Media paths resolve through `mediaUrl()`; a CDN base later is a one-line change.

## 8. Modes

Runtime config, never by editing code: `dev` (mock + dev panel), `dev:api` (api + panel),
`build:preview` (mock + panel), and `build`/`build:myket`/`build:bazaar` (API-family, panel off).
The API-family config is intended to exclude mocks, the dev panel/gallery and dev-only messages;
current artifact scans were not rerun for this handoff, so verify `dist/` before release. The
API-production transform uses a base-only `fa.json` module; mock/preview keeps all messages.

## 9. Dev panel

The dev panel is a collapsible edge drawer, visually separate from the app and lazy loaded. The
current drawer contains role/test-user switching, theme and release store/version simulation only.
Selected city, scenarios, reset, arbitrary route jump, booking/notification/payment simulation and
custom "now" are historical controls, not current UI. It is disabled in API-family builds.

## 10. Formatting

All through `src/lib/format.ts`, never by hand:

- Persian digits everywhere (`۰۱۲۳۴۵۶۷۸۹`), thousands separator `٬`, decimal separator `٫`, percent `٪`.
- Money: `۱٬۲۵۰٬۰۰۰ تومان` (integer Toman).
- Dates are Jalali (`۱۹ آذر`), times 24h (`۱۰:۳۰`), time zone `Asia/Tehran`, week starts Saturday.
- "Today" is decided against `serverTime` from the payload, not the device clock.

## 11. Icons

- Tabler icons only, used with restraint. Outline by default.
- Filled + gradient only for category tiles and quick-access tiles (health is pink-red).
- The «سر وقت» logo mark and the measured BottomNav pill/notch path are deliberate custom SVGs.

## 12. Motion and accessibility

Full detail in design-system.md §8. The hard rules:

- CSS only, no animation library. Three durations (120 / 220 / 360ms), one easing.
- Animate transform and opacity only (exceptions: chart line, theme colours).
  Use `transition-motion`, `pressable`, `enter enter-N`, `slide-indicator` — not `transition-all`.
- Entrance, count-up and chart play on a screen's first visit only.
- One looping animation in the app (the calendar). One blurred layer per screen; never animate blur.
- Everything switched off by `prefers-reduced-motion`; the UI must still work.
- Icon-only buttons need an `aria-label`. Decorative images get `alt=""`. Visible focus ring.

## 13. State

React context only for truly shared state: session, role, selected city (D15). Filters, tabs
and pagination live in the URL; the rest is local component state.

## 14. Quality gates

These are the gates for new work. The current handoff is explicitly **partial** because full ESLint
fails; that debt is recorded in `handoff.md`/`backlog.md`, not hidden or treated as a passing gate.

A task is done only when: it works, all states exist (skeleton, empty, error, no-results — both
themes), typecheck and lint pass, the build passes, roadmap and progress are updated, and any
change to shared code has been compared with `docs/reference/baseline/`.

```
npx tsc --noEmit      # typecheck
npx eslint .          # lint
npm run build         # production build
npx vitest run        # booking logic and money tests (from Phase 4 on)
```

ESLint enforces inside `src/App.tsx`, `src/components` and `src/screens`: no Persian literals, no
physical `ml- mr- pl- pr- left- right-` classes, no arbitrary Tailwind values, no raw colours, no
colour/all transitions (see `eslint.config.js`).

## 15. Anti-drift

1. Before any task read `AGENTS.md`, `docs/progress.md` and the docs related to the task.
2. `features.md` is the scope; write changes there first, then build them.
3. If a request or idea conflicts with the docs, follow the question policy in §17.
4. Never invent product rules (cancellation, refunds, money, permissions): blocking questions go to
   `open-questions.md`; other defaults are recorded in `decisions.md`.
5. Done = working + all states + both themes + gates + roadmap/progress updated (§14).

## 16. Where the brief and the reference images disagree

- Name is «سر وقت» everywhere (images say «نوبتی»).
- Copy, numbers and item order follow the brief.
- **Current Home hero:** headline on the physical right and calendar illustration on the physical left;
  the header wordmark is static at the right in RTL. Earlier reference-image/animated-header wording is
  superseded by the current code and D106/D107.
- The management business card, the income card and today's stats are laid out right to left in the
  order the brief lists them, which mirrors the reference images for those three blocks.
- Rating, review count, category and distance of «سالن زیبایی آریا» are the same on all three
  screens (`۴٫۹`, `۳۸۶`, «خدمات زیبایی و آرایشی», `۱٫۶ کیلومتر`).

## 17. Questions and defaults

Stop and ask only about money, refunds, permissions, user data or privacy, or changes that are
costly to reverse. For everything else choose a sensible default, record it in
[decisions.md](./decisions.md), and continue. Ask all questions once, at the start of a phase, and
list them in your report with your recommendation.
