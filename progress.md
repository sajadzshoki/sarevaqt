# Progress

## Stage 1 — look and feel of three screens. Done.

Docs, tokens (light + dark), i18n, API-shaped data, formatters, base components, the three screens
(Home, Business Page, Business Management) and the preview control.

## Stage 2 — polish and motion pass. Done.

Same three screens, same core tokens, content and stack. No redesign.

### Visual polish

- [x] Hero matches the reference: illustration on the physical right, headline hugging the left edge,
      shaded cloud spheres behind the calendar that fade into the page
- [x] Three depth levels (background, cards, floating); dark surfaces get a lighter top stop, a top
      highlight and a violet-tinted shadow
- [x] Bottom nav: active circle sits inside the bar, labels on one line, glass at 88% / 86%,
      content ends with `pb-nav` (bar + safe area)
- [x] Promo banner: photo is a transparent cut-out (no edges), one sparkle and one orange glow
- [x] Business cards: same bottom shade on every photo under the rating; photo ratio 3:2 (closer to the reference)
- [x] Icon scale `icon-sm|md|lg|xl` with stroke tuned per size
- [x] One vertical rhythm (20 / 12 / 8); `SectionHeader` no taller than its title
- [x] Radius nesting (rows `lg` + 8px padding → thumbs `sm`; panel `xl` + 16px → logo tile `md`)
- [x] `Photo`: fixed box, soft placeholder, fade-in — no layout shift
- [x] Optical fixes: header icons aligned to the page edge, «مشاهده همه خدمات» centred with its chevron,
      no orphan words in the about text and the upgrade banner
- [x] Health tile carries a faint pink tint, as in the reference
- [x] Browser status-bar colour follows the theme (`theme-color` from `--color-bg`)
- [x] Images as WebP: bundle 927 KB → 672 KB

### Motion (design-system.md §8)

- [x] Tokens: fast 120ms, base 220ms, slow 360ms, `cubic-bezier(.22, 1, .36, 1)`
- [x] Screen entrance: fade + 8px rise, 40ms stagger, first visit only, done within 500ms
- [x] Screen change: fade + 16px slide; salon card photo ↔ cover as a shared element (View Transitions);
      plain fade where unsupported; Back restores the Home scroll position
- [x] Press: scale .97, smooth release
- [x] Favourite: single pop with orange fill
- [x] Tabs and bottom nav: sliding indicator; items change the active state, open no pages
- [x] Business Page: scroll-driven cover parallax; header turns to glass and shows the name
- [x] Management: income counts up once, chart line draws once
- [x] Calendar: 4px float, the only loop
- [x] Theme switch: crossfade
- [x] `prefers-reduced-motion`: everything off, UI still works
- [x] One blurred layer per screen, blur never animated, no scroll listeners
- [x] ESLint rule against colour/all transitions in components

### Verified (headless Chromium 161)

360px and 430px, light and dark, all three screens:

- no horizontal overflow, no truncated text, every pressable ≥ 44px, one `backdrop-filter` layer per screen
- last content clears the floating bar by 19px (nav) / 36px (CTA) at the end of the scroll
- the only wrap is «پرداخت کارت» at 360px, by design (labels centre in a two-line space below 384px)
- after settling, the only running animation is the calendar float (plus the scroll-linked parallax)
- view transitions fire for open, back, screen switch and theme; mid-transition frames show the photo morph
- parallax offset 27.8px at 100px scroll; header glass off at 100px, on at 420px
- count-up and chart mid-way at 330ms, final at 1.8s; neither replays on return
- reduced motion: 0 animations, 0 view transitions, income shown at once
- typecheck, lint and build pass

### Limits and open points

- Not measured on a physical mid-range Android phone; it is built for one (see the blur and
  transform/opacity rules) but the smoothness claim is untested on device.
- Parallax needs scroll-driven animations, the photo morph needs View Transitions; other browsers
  get a still cover and plain fades (design-system.md §10).
- Three values sit outside the "three durations, one easing" set, on purpose: 720ms (2 × slow) for
  the count-up and chart line, and 4s `ease-in-out` for the float.
- The income count-up is a 30-line `requestAnimationFrame` hook; everything else is CSS.
- The management business card, the income card and today's stats still follow the brief's
  right-to-left order, which mirrors the reference images (rules.md §12). Only the hero was flipped.
- White text on the orange promo buttons is below AA contrast (design-system.md §10).
- Still React + Vite rather than Nuxt 4 + Vue 3 (rules.md §2).

## Next (not started, out of scope)

- Port to Nuxt 4 if required: tokens.css, `fa.json` and the data JSON move as they are.
- Booking flow, search, reviews and info tabs, remaining bottom-nav destinations.
