# Archived: design-system audit sections 14-15

> Moved here on 2026-12-28 during the Phase 2 documentation cleanup (one commit, revertible).
> Agents do not read `docs/archive/` unless asked. Content below is verbatim unless a note says otherwise.

---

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
