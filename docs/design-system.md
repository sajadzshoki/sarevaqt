# سر وقت — design system

Source of truth in code: `src/styles/tokens.css`. This file explains it.

The approved UI is the visual source of truth (decision D2): everything below describes what the
code actually does. Rules from the provided `sarvaght-design-system.md` that the code does not
have yet are merged in as §11–§13 (states, forms, admin layout — built in Phases 2/6). Conflicts
between the two documents are listed in §14 and are **not** applied to the look.

## 1. Personality

Soft, luminous, dimensional. Violet dominates and carries structure and interaction.
Orange is a spark, reserved for moments of attention:

- the CTA gradient's warm end, the discount, the key words of the hero headline,
- the promo action button, the active bottom-nav label in dark mode (except «بیشتر», which uses `primary`), a favourited heart,
- one orange glow and one sparkle on the discount banner.

Nothing else is orange. Do not colour everything.

## 2. Colour tokens

Used as Tailwind colours: `bg-surface`, `text-text-muted`, `border-border`, …

| Token | Light | Dark |
| --- | --- | --- |
| `bg` | `#F0ECFD` | `#121214` |
| `surface` | `#F7F4FE` | `#1B1B20` |
| `surface-2` | `#EBE5FD` | `#26262B` |
| `border` | `rgba(255,255,255,.85)` | `rgba(196,181,253,.16)` |
| `text` | `#15113A` | `#F5F3F7` |
| `text-muted` | `#5C5880` | `#B8B4C2` |
| `primary` | `#5B34E6` | `#8B6CFF` |
| `primary-strong` | `#4A23B0` | `#5B3FD9` |
| `accent` | `#FF7A1A` | `#FF9230` |
| `success` / `success-bg` | `#0E7A5F` / `#D3F3E8` | `#5EE6B0` / `#173F3D` |
| `info` / `info-bg` | `#2456D6` / `#DCE6FD` | `#6CB6FF` / `#1B2F5C` |
| `danger` / `danger-bg` | `#C9353F` / `#FDE1E3` | `#FF7C85` / `#4A1F33` |
| `rating` | `#FFB020` | `#FFB020` |

Derived tokens (added because the table above cannot express them; keep this list short):

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| `surface-top` | `#FFFFFF` | `#24242A` | top stop of the card gradient (the "lit from above" look) |
| `glass` | surface @ 88% | `rgba(27,27,32,.86)` | bottom nav, glass header |
| `scrim` | `rgba(21,17,58,.45)` | same | buttons and pills over photos |
| `on-primary` | `#FFFFFF` | `#FFFFFF` | text/icons on gradients, scrim, accent |
| `accent-bright` | `#FFA352` | `#FFA352` | orange text/icons sitting on the promo gradient |
| `nav-active` | `primary` | `accent` | label of the active bottom-nav item; the «بیشتر» item always uses `primary` |
| `blur-nav` | `8px` | `8px` | `nav-bar-backdrop` blur behind the floating bottom nav |
| `nav-border` | primary 32% mixed with `border` | primary 38% mixed with `border` | 1px SVG pill/notch outline |
| `gradient-nav-orb` / `elevation-nav-orb` | accent → `#C45FB5` → primary; `0 8px 22px rgba(124,77,255,.45)` | same gradient and shadow | raised active-item orb |
| `gradient-nav-orb-more` | primary → `primary-strong` | `#8B6CFF` → `#5B3FD9` | violet orb for the active «بیشتر» item |
| `promo-action` / `on-promo-action` | `#FFFFFF` / `#4A23B0` | `accent` / `#FFFFFF` | button on the upgrade banner |
| `on-soft` | `#4A23B0` | `#F5F3FF` | text on `surface-2` fills: soft button, price pill |
| `chart-area` | primary @ 28% | primary @ 34% | fill under the income line |
| `icon-from` / `icon-to` | `#8B6CFF` / `#5B34E6` | `#B7A4FF` / `#7C5CFF` | filled violet icon gradient |
| `icon-health-from` / `icon-health-to` | `#FF7AA2` / `#F0364F` | same | filled health icon gradient |
| `--cloud-light` / `-mid` / `-shade` | `#FFFFFF` / `#E4DAFD` / `#C6B4F7` | `#6F58EE` / `#3D2DA8` / `#1C1850` | hero cloud spheres |
| `backdrop` | `#E4DDF9` | `#0D0E11` | desktop gutter outside the 470px column |
| `tool` / `tool-active` / `on-tool` | neutral | neutral | dev panel only |

## 3. Gradients

The three brand gradients have a physical direction — they are **not** mirrored in RTL.

| Utility | Value |
| --- | --- |
| `bg-gradient-cta` | `linear-gradient(to right, #FF8A3D 0%, #C45FB5 28%, #6A3BD9 58%, #4A23B0 100%)`, white text |
| `bg-gradient-promo` | `linear-gradient(135deg, #4828C4, #6E4BF5 55%, #823DDC)` |
| `bg-gradient-brand` | `linear-gradient(160deg, #7C4DFF, #5B34E6 60%, #F08A5D)` — business logo |
| `bg-gradient-card` | `surface-top` → `surface` (top 80%) |
| `bg-gradient-button-primary` / `-soft` / `-accent` / `-promo` | restrained vertical button gradients built from the existing variant tokens |
| `bg-gradient-card-health` | card gradient ending in a faint `danger-bg` tint — the health tile only |
| `bg-gradient-page` | two soft violet radial glows over `bg` — never more than two; the first sits behind the hero illustration |
| `bg-gradient-cloud` | shaded sphere for the hero clouds (highlight top-left, shade bottom-right) |
| `bg-gradient-photo` / `bg-gradient-cover` | dark shade at the bottom / top of a photo, under chips and buttons |
| `bg-gradient-orb` | the one orange glow on the discount banner |
| `bg-gradient-nav-orb` | `linear-gradient(135deg, accent, #C45FB5 45%, primary)` — active bottom-nav orb |
| `bg-gradient-nav-orb-more` | `linear-gradient(135deg, primary, primary-strong)` — violet orb for the active «بیشتر» item |
| `bg-gradient-placeholder` | soft fill shown while a photo loads |
| `bg-gradient-fade` | `bg` fading to transparent, behind the sticky CTA |

## 4. Depth: three levels

| Level | What sits there | Recipe |
| --- | --- | --- |
| 0 — background | page, hero clouds | `bg` + `bg-gradient-page`; clouds are gradients masked into the page (`mask-cloud`) |
| 1 — cards | cards, tiles, rows, chips, search, tabs | `bg-gradient-card` + 1px `border` + `shadow-card` |
| 2 — floating | glass header, sticky CTA, active nav orb | `bg-glass` + `backdrop-blur-glass` + `shadow-float`; shared buttons `button-3d`; nav fills the SVG with translucent `glass` plus `nav-bar-backdrop` (`blur-nav` = 8px), SVG `nav-bar-shadow`, and orb `nav-orb-shadow` |

| Shadow | Light | Dark |
| --- | --- | --- |
| `shadow-card` | `0 1px 2px rgba(91,52,230,.06)`, `0 8px 24px rgba(91,52,230,.10)` | inset top highlight `rgba(255,255,255,.09)`, `0 10px 28px rgba(0,0,0,.35)`, faint violet tint `0 6px 20px rgba(91,52,230,.10)` |
| `shadow-float` | `0 2px 6px rgba(91,52,230,.08)`, `0 14px 36px rgba(91,52,230,.20)` | inset top highlight `.12`, `0 14px 36px rgba(0,0,0,.5)`, faint violet tint `0 8px 26px rgba(91,52,230,.14)` |
| `button-3d` | inset white top highlight `.35`, `0 3px 8px rgba(91,52,230,.16)`; pressed shadow is shorter | inset white top highlight `.14`, `0 3px 8px rgba(0,0,0,.32)`; pressed shadow is shorter |
| `shadow-cta` | retained token for legacy/specific CTA use | same |
| `shadow-raised` | `0 6px 14px rgba(91,52,230,.42)` | `0 6px 18px rgba(139,108,255,.5)` |

In dark mode a surface is never a flat fill: a neutral charcoal base, lighter top stop, faint violet
border, 1px top highlight, dark drop shadow plus a restrained violet-tinted one. Primary/accent and
status hues are preserved; the light palette is unchanged.

Things over photos (heart, back, share, rating, image counter) use `bg-scrim`, no blur; the photo
gets `bg-gradient-photo` / `bg-gradient-cover` underneath so they read the same on any picture.

**Blur budget:** glass is used by the shared page header, open overlays, and the bottom nav. The nav
uses translucent `glass` in its SVG plus `nav-bar-backdrop` (`blur-nav` = 8px) so scrolling content
stays readable; it is not a solid surface. Never add another blurred decoration. Business management
intentionally combines its persistent bottom nav with the sticky page header. Glows, clouds and orbs
are gradients, never `filter: blur`.

## 5. Shape, spacing, rhythm

| Radius | Value | Used for |
| --- | --- | --- |
| `rounded-sm` | 12px | thumbnails, inner shapes |
| `rounded-md` | 16px | tiles, logo tile |
| `rounded-lg` | 20px | cards, rows, banners, tabs |
| `rounded-xl` | 32px | panel over the cover photo |
| `rounded-full` | pill | chips, search, CTA, icon buttons |
| BottomNav pill | 33px radius / 66px height | measured SVG path; 16px side margins and safe-area offset |

**Radius nesting:** inner radius = outer radius − padding. Row `lg` (20) with 8px padding → thumb `sm` (12).
Panel `xl` (32) with 16px padding → logo tile `md` (16). Dev panel `md` (16) with padding → items `sm` (12).
Content that touches the edge (card photos) is clipped by the card itself.

**One vertical rhythm** on the 4px scale:

| Gap | Class | Between |
| --- | --- | --- |
| 20 | `gap-5` | sections |
| 12 | `gap-3` | a section title (or tabs) and its content; grid cards |
| 8 | `gap-2` | sibling rows and tiles |

Page padding `px-4` (16). Customer screens keep their local page padding; business management owns
the same `px-4` and `pb-nav` clearance once in `BusinessManagementLayout`. `SectionHeader` is exactly
as tall as its title, so these gaps are real.
App column: `max-w-app` = 470px. Touch target ≥ 44px (visually smaller controls extend with `::after`).

**Safe areas:** `pt-safe` and `pb-safe` add `env(safe-area-inset-*)` to a 12px base. Shared page
headers own their top safe-area padding. Scrolling content ends with `pb-nav` (120px plus the safe
area) or `pb-cta`, so the last item clears the 66px bar and its 26px-raised orb. Management’s dirty
Settings and Schedule actions use `bottom-nav-offset` (112px plus the safe area) to stay above the orb.

**Narrow screens:** `xs:` starts at 384px. Below it, optional chevrons are dropped and chip padding
tightens so nothing truncates at 360px.

## 6. Typography

Vazirmatn variable, self-hosted. Each utility sets size, line-height and weight. The customer hero
additionally uses the self-hosted OFL Lalezar display face through `font-display`.

| Utility | Size / weight | Line height | Used for |
| --- | --- | --- | --- |
| `text-hero` | 24 / 800 | 1.5 | Home headline |
| `text-display-hero` | 36 / 400 | 1.35 | Lalezar customer hero |
| `text-title` | 20 / 800 | 1.5 | page titles, business name, logo word |
| `text-section` | 16 / 700 | 1.5 | section titles, CTA label |
| `text-body` | 14 / 400 | 1.8 | body copy; add `font-bold` for row titles |
| `text-small` | 12 / 500 | 1.6 | meta, labels, chips, badges |
| `text-figure` | 28 / 800 | 1.3 | income figure |

Numbers use Persian digits. Paragraphs use `text-pretty`, short banner copy `text-balance` (no orphan words).

## 7. Icons and imagery

Tabler icons only. One size scale; the stroke is tuned per size so lines look equally heavy.

| Utility | Size | Stroke (24 grid) | Used for |
| --- | --- | --- | --- |
| `icon-sm` | 16 | 2.1 | inside chips, badges, meta lines, links |
| `icon-md` | 20 | 1.9 | section titles, search, row chevrons, small scrim buttons |
| `icon-lg` | 24 | 1.75 | header actions, active nav orb, stat and amenity tiles, CTA |
| `nav-item-icon` | 22 | 1.75 | inactive BottomNav outline icons |
| `icon-xl` | 28 | 1.75 | category and quick-access tiles, logo mark |

- Outline everywhere by default. Quick-access tiles may use the violet gradient (`icon-gradient`) and
  health pink-red (`icon-gradient-health`); the current Home category grid deliberately uses neutral
  muted icons instead. Tabler has no filled scissors or users icon, so those two take the same gradient
  on their stroke when a tonal tile is used.
- Filled is also used for state glyphs, never for decoration: rating star, favourited heart, and an
  active bottom-nav icon when the route supplies `activeIcon`. A verified badge is a legacy/available
  glyph, not a current public business badge (D78).
- Logo: violet calendar with an orange check + «سر وقت».
- Hero: headline on the physical right and the 3D violet calendar with an orange clock on the physical
  left, with cloud spheres behind the illustration (`CloudBackdrop`). The header wordmark is static.
- Photos go through `Photo`: a box with a fixed size or aspect ratio and a soft placeholder; the image
  fades in when loaded. Nothing shifts while images load. BusinessCard photos use a fixed 112px height
  (`business-card-photo`), not a width-dependent 3:2 box.
- Banner photos are transparent cut-outs (WebP), so there is no photo edge to blend.

## 8. Motion

Calm and barely noticed. No bouncing lists, no long waits, no animation library.

### Tokens

| Token | Value | Use |
| --- | --- | --- |
| `--duration-fast` | 120ms | press down |
| `--duration-base` | 220ms | state changes, entrance of one section |
| `--duration-slow` | 360ms | screen change, theme crossfade, favourite pop |
| `--ease-out` | `cubic-bezier(.22, 1, .36, 1)` | everything |
| `--stagger` | 40ms | entrance delay per section |
| `--enter-rise` | 8px | entrance distance |
| `--nav-shift` | 16px | slide on screen change |
| `--duration-draw` | 720ms (2 × slow) | chart line and income count-up |
| `--duration-float` / `--float-distance` | 4s each way / 4px | the one loop |
| `--parallax-range` / `--parallax-shift` | 288px / 80px | cover parallax |

### Rules

- Animate **transform and opacity only**. Exceptions: the chart line (`stroke-dashoffset`), theme
  colours (fallback path), and the explicit BottomNav notch/orb position motion. In components use
  `transition-motion`, `pressable` or the utilities below; ESLint rejects `transition`,
  `transition-all`, `transition-colors`.
- Colour state changes (active label, icon colour on the glass header) switch instantly; anything that
  should feel soft is done by crossfading two layers.
- One looping animation in the whole app (the calendar). Its easing is `ease-in-out` so the loop has no seam.
  The dev-only UI gallery also demonstrates the skeleton's opacity pulse; it is not part of the approved screens.
- Never animate blur. The glass header changes opacity only.
- No scroll listeners for decorative motion: parallax is scroll-driven CSS and headers use
  `IntersectionObserver`.

### Catalogue

| Motion | Trigger | What happens | Timing |
| --- | --- | --- | --- |
| Press (`pressable`) | pointer down | scale to .97, released smoothly | fast down, base up |
| Screen entrance (`enter enter-N`) | first visit to a screen | sections fade in and rise 8px, 40ms apart (index capped at 7) | base each, all done within 500ms |
| Screen change | navigation | old and new fade and slide 16px along the reading direction; the salon card photo grows into the cover and back (shared element) | slow |
| Screen change, fallback | no View Transitions | new screen fades in (`animate-screen`) | slow |
| Favourite | tap | filled orange heart fades and scales in, one pop to 1.25 | base, pop slow |
| Tabs (`slide-indicator`) | tap | one underline slides to the active equal-width tab | base |
| BottomNav notch and orb | route/active item changes | one `requestAnimationFrame` loop moves the measured SVG notch and orb together for 360ms with `cubic-bezier(.22,1,.36,1)`; reduced motion jumps | 360ms, explicit motion exception |
| Glass header | page sentinel / cover scrolled away | sticky glass layer appears; cover title and button circles crossfade | base |
| Cover parallax (`parallax`) | scroll | cover image lags, up to 80px over the cover height | scroll-driven, compositor |
| Income count-up | first visit to Management | 0 → value, width reserved so nothing moves | draw, after 120ms |
| Chart line (`chart-line`, `chart-reveal`) | first visit to Management | line draws left to right, then area and dots fade in | draw, then slow |
| Calendar float (`animate-float`) | always | 4px up and down | 4s each way |
| Bottom sheet | open / close | sheet slides up/down; backdrop fades | slow |
| Dialog | open / close | dialog fades and rises 8px; backdrop fades | slow, no bounce |
| Toast | show / dismiss | toast rises and fades in; exits with a short fade | slow / base |
| Skeleton pulse (`skeleton-pulse`) | dev gallery only | opacity-only pulse; never colour animation | slow, infinite alternate |
| Theme switch | toggle | snapshot crossfade; fallback transitions the colours | slow |
| Photo | image loaded | fades in over its placeholder | base |

"First visit" is tracked in `App` (`data-enter="true"` on the screen root): entrance, count-up and chart
never replay when you come back to a screen.

### View transitions

`runTransition()` in `src/lib/motion.ts` wraps the state change in `document.startViewTransition` and sets
`data-transition="forward|back|theme"` on `<html>`; tokens.css styles the snapshots.
Named elements: `vt-cover` (salon card photo and cover — same name, so the browser morphs one into the
other), `vt-panel`, `vt-header` (they fade above the moving photo), `vt-tool` (dev panel stays still).
Only one element per name may exist at a time.

### Reduced motion

With `prefers-reduced-motion: reduce`: no view transitions, no CSS animations, transitions are instant,
the count-up shows the final value, parallax and float are off, and the BottomNav notch/orb jump directly
to the route target. Everything still works.

## 9. Components (`src/components/base`)

| Component | Notes |
| --- | --- |
| `Button` | variants `cta` (gradient), `primary`, `soft`, `accent` (promo only), `promo` (upgrade banner). Shared token gradients, top highlight and pressed depth via `button-3d`. Sizes `sm` `md` `lg`. `block` = full width with content centred together; add `spread` to push icons to the edges. |
| `PageHeader` | one sticky mobile header with optional back/actions and description. Uses an `IntersectionObserver` sentinel for the translucent glass state; `overlay` preserves the business-cover fixed header and scroll-revealed title. Home keeps a static, default-text-color «سر وقت» wordmark at the inline-start (right in RTL) edge, with no scroll animation. The hero headline has two controlled lines; its second line stays on one line and highlights «سر وقت» in `accent`. |
| `IconButton` | 44px circle. `plain`, or `scrim` over photos; `onSurface` fades the scrim when the button sits on a glass bar. Optional `dot`. |
| `FavoriteButton` | scrim button + heart; fills orange with one pop. Position it with a wrapper. |
| `Card` | the level-1 surface. `radius` `md` or `lg`. |
| `Chip` | pill, card recipe, leading icon, optional trailing chevron. |
| `SearchField` | pill input with leading search icon. |
| `CategoryTile` | icon/artwork over a label; `tone` supports violet/health and other semantic tones. Home passes `neutral compact` for its uniform four-column grid; other surfaces may use tonal artwork. |
| `SectionHeader` | icon + title at the start, optional «مشاهده همه» at the end; as tall as the title. |
| `Tabs` | equal-width tabs, one sliding underline. |
| `ListRow` | leading media, title + subtitle, trailing slot. Radius `lg`, 8px padding. |
| `StatusBadge` | tones `success`, `info`, `danger`; optional dot. |
| `StatTile` | icon, number, label. |
| `AmenityTile` | outline icon over a label; card recipe; long labels centre in a fixed two-line space below `xs`. |
| `PricePill` | `surface-2` pill with the Toman price; sits at the end of a `ListRow`. |
| `Skeleton` | surface-shaped loading placeholder; `pulse` opts into the Phase 2 opacity-only pulse. |
| `EmptyState` | empty card with optional illustration, one short line and optional action; `bare` variant drops the card surface for illustration-led states. |
| `NoResults` | empty-state variant that echoes the query. |
| `ErrorState` | recoverable data error with danger tokens and one soft retry action. |
| `AppErrorBoundary` | catches resource/render errors so the route fallback and dev panel can remain usable. |
| `Input` | labelled token field with helper, error and disabled states. |
| `Select` | searchable Radix-popover combobox with options, no-results, disabled and error states. |
| `DatePicker` | Jalali month grid, Saturday-first weeks, selected/today/disabled days and inline errors. |
| `TimeSlotGrid` | equal time cells with selected, disabled and error states. |
| `BottomSheet` | Radix dialog bottom sheet with sliding motion and a fading backdrop; `fullScreen` uses the app-width fixed sheet, scrollable content and optional fixed safe-area footer. |
| `SearchFiltersSheet` | draft-based full-screen discovery editor composed from `SearchField`, `Select` and `Chip`; applies once through the URL and keeps the selected city read-only. |
| `Dialog` | centred Radix modal dialog with focus management and token motion. |
| `Toast` / `ToastProvider` | success, info and danger toasts with auto-dismiss and a close action. |
| `BusinessCard` | flex column with a fixed 112px photo (`business-card-photo` + `--business-card-photo-height: 7rem`, no flex shrinking) so every card photo has the same height at any width, bottom shade, heart, rating, name, distance/open state and two-line services; grid/carousel items stretch to equal height. `sharedCover` marks the photo that morphs into the cover. |
| `Switch` | 44×24px token track with an extended touch target; the unchecked light-mode track has a violet-tinted ring and the knob has a visible card shadow. |
| `PromoBanner` | `bg-gradient-promo`; `stack` (discount, cut-out photo, sparkle + orange glow) or `inline` (upgrade). Decoration is static. |
| `BottomNav` | controlled React/Tailwind RTL bar: 66px high, 33px pill radius, 16px side margins, safe-area offset. One filled/stroked SVG path contains an 88×34px cubic notch; `ResizeObserver` measures width and dynamic symmetric padding keeps 3–5 equal columns aligned with the 75px edge clamp. The 52px gradient orb sits at `top:-26px`; active in-bar icon is hidden and the route supplies `aria-current="page"`. Labels use 12px type/two-line space; targets are at least 44px at the 360px test width. The SVG uses translucent `glass`, with `nav-bar-backdrop` blur(8px), a violet border and shadow; the active «بیشتر» orb/label use `primary` in both themes. |
| `Avatar` / `Photo` / `Thumb` | fixed person/photo box; uploaded images fade in, while photo-less avatars use a stable per-user gradient and initial. |
| `Sparkline` | smooth line + area; draws once on first visit. Time runs left → right. |
| `CloudBackdrop` | hero cloud spheres. |
| `Logo`, `BrandMark`, `Rating`, `IconGradients` | small helpers. |

Management `QuickAccessCard` uses the existing tonal gradients, raised icon well, border/highlight,
static decorative circles and pressed depth; it adds no animation library. `BusinessMorePanel` keeps
Packages and Settings as route-backed destinations while the owner BottomNav exposes More.

Position components from the outside (a wrapper), not by passing `absolute` into a component that
already sets `relative`: class names are joined, not merged. `AppErrorBoundary` and `IconGradients`
are app-level infrastructure rather than separate gallery cards; the gallery uses the shared SVG
gradient definitions supplied by `App`.

## 10. Known trade-offs

- White text on `accent` (the promo buttons) matches the reference but is below WCAG AA contrast for
  small text. It is kept bold and limited to two buttons; revisit before production (OQ-8).
- Cover parallax needs scroll-driven animations (Chrome 115+, Safari 26+). Other browsers show a still cover.
- The photo morph and the snapshot crossfades need View Transitions (Chrome 111+, Safari 18+,
  Firefox 144+). Other browsers get the plain fades.

## 11. States (Phase 2 gallery)

Every data screen has **skeleton, empty, error and no-results** states in the same visual
language: same radius, borders and type scale; state blocks sit where the list would be, never
shift the layout around them.

- `Skeleton` — `surface-2` shapes matching the real rows/cards. Route loading keeps static
  placeholders; the dev gallery demonstrates the optional opacity-only pulse.
- `EmptyState` — optional transparent illustration (bundled under `src/assets/media/empty-state/`, fixed aspect to avoid layout shift), one short line (`text-body`, `text-text-muted`) plus one soft
  action; no orange.
- `ErrorState` — `danger` tokens for the icon/headline only, one retry button (`soft` variant).
- `NoResults` — empty-state variant with the query echoed in the copy.
- Loading, empty and error are driven by the data layer, never faked inside a component. The mock
  scenario store/tests can exercise them; the reduced dev drawer no longer exposes a scenario control.

## 12. Forms and overlays (Phase 2 UI kit)

Base components provided in Phase 2, styled only with the tokens above: `Input`, `Select` (searchable — used
for province, city, neighborhood), `DatePicker` (Jalali year/month/day selection), `TimeSlotGrid`, `BottomSheet`,
`Dialog`, `Toast`.

Rules that apply to all of them:

- Field height ≥ 44px; label above the field (`text-small`, `text-text-muted`); helper/error text
  `text-small` in `danger` tokens; focus ring = the global `--focus-ring`.
- Inputs are level-1 surfaces (`bg-gradient-card`, `border`, `shadow-card`, `rounded-lg`); sheets
  and dialogs are level-2 (glass/float, one blurred layer max per screen).
- All copy through `t()`; logical classes only; RTL by default. Bottom sheet slides up with a
  fading backdrop (motion §8); dialog uses the `slow` duration, no bounce.
- `TimeSlotGrid`: equal cells (`rounded-md`), selected = `primary` fill with `on-primary`, disabled
  = `surface-2` + `text-muted`; one sliding/soft highlight, transform+opacity only.

## 13. Admin layout (rule from the provided file; built in Phase 6)

Desktop-first: designed for ≥1280px, usable at 768px. Sidebar on the **right** (RTL), page header,
data tables (`DataTable`, `Sidebar`, `PageHeader`). Same colour/radius/type tokens, but denser
spacing (gaps down one step), **flat cards** (border, no illustration, no glass, no photo
gradients), violet for actions only — no promo gradients or hero treatment. Mobile: admin stays
desktop; no bottom nav. The mobile UI lock does not restructure this layout or its routes; admin
screens still use the shared button primitive without a separate admin layout treatment.

## 14. Conflicts with the provided `sarvaght-design-system.md`

Listed, not applied (D2). The approved look wins.

1. **Promo banner photo.** Provided polish rule: "blend the photo edges into the gradient".
   Code: photos are transparent WebP cut-outs, so there is no edge (design-system §7) — the
   approved Stage-2 treatment. No change.
2. **Glass opacity.** Foundations say "about 70% opacity"; the same file's polish rules say to
   increase it. Code: 88% (light) / 86% (dark), verified against the reference — code wins.
3. **Button variants.** Provided base list: cta, primary, soft. Code adds `accent` (promo) and
   `promo` (upgrade banner) for the two banner buttons — extension, kept.
4. **Motion durations.** Provided set: fast/base/slow + one easing. Code adds two documented
   exceptions: 720ms (2 × slow) for count-up/chart line, 4s ease-in-out for the calendar float —
   kept, listed in §8.
5. **BottomNav active item.** Provided: "raised violet circle or halo". Code: the circle sits
   slightly raised inside the bar; labels have two-line space and «بیشتر» uses `primary` in both themes.
6. **Colour/radius/typography/gradient/spacing values, hero placement, motion catalogue,
   component list:** older values are historical where they conflict with current code; see §7/§9/§15
   and D107 rather than treating this list as a current visual specification.

The Phase 2 states, forms, overlays and dev-only `/dev/ui` gallery (§11–§12) are implemented.
The admin components (§13) remain for Phase 6; the basic loading/empty/error foundations are
present in Phase 1.

## 15. B–D UI audit components and assets

- `Switch`: a token-styled `button[role="switch"]` for schedule and profile theme rows; it keeps a
  44px touch target and does not branch on theme in the component.
- `ServiceSelectionCards`: selectable `aria-pressed` cards/chips for staff capabilities; selection is
  local form state and is persisted through the existing staff service contract.
- Schedule weekday cards use the existing `Card`/`Select`/`Button` primitives. From/to values are
  30-minute options rendered by `formatMinuteTime` (Persian digits, 24-hour), never native time inputs.
  Sticky action bars use existing glass/surface tokens and safe-area padding.
- The customer hero uses the bundled, unmodified Lalezar Arabic/Latin WOFF2 files and their SIL OFL
  license under `src/assets/fonts/lalezar/`; `--font-display` and `text-display-hero` are documented
  type tokens. No runtime font CDN is required.
- `SectionHeader` may receive category artwork through `imageUrl`; the best-in-category rows use
  the category PNG/fallback instead of a star. Quick-action tiles may use distinct category tones.
- Shared `Input` uses an explicit example map for known labels and a Persian generic fallback when no
  placeholder is supplied. Raw text inputs/textareas and OTP boxes have explicit Persian placeholders;
  checkbox, hidden, file and other non-text input types are excluded.
