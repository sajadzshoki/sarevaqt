# Archived: superseded decisions

> Moved here on 2026-12-28 during the Phase 2 documentation cleanup (one commit, revertible).
> Agents do not read `docs/archive/` unless asked. Content below is verbatim unless a note says otherwise.


## D9 (Historical revenue-model requirement; current model is D23/D24/D48.)

- **D9 — Historical revenue-model requirement:** commission or package behavior must remain configurable,
  never hardcoded. The current code implements this through booking/showcase mode, commission policy,
  packages and ledger types; there is no `revenueModel` field on `BusinessDetail`. (Product prompt.)

## D105 (Superseded by D106. Do not restore the scroll-animated Home logo.)

- **D105 — Historical Home logo scroll animation (superseded by D106; do not restore).**
  At the top of Home, the orange «سر وقت» wordmark remains in the hero and the header shows controls only.
  As the page scrolls down, the matching logo and text fade into the sticky header and ease to their previous
  right-aligned header position; returning to the top fades the header copy out and restores the hero state.
  The reveal uses the existing 220ms opacity/transform motion tokens and becomes instant with reduced motion.
  This preserves D104’s hero-branding correction while restoring the requested scroll destination.

## Earlier unnumbered notes (Stage 1-2)

- **Historical reference wording, superseded by D107:** the current Home hero has the headline on the
  physical right and illustration on the physical left; the management
  business card, income card and today's stats keep the reference's right-to-left order; the name is
  «سر وقت» everywhere. Reason: reference wins where the brief and the images disagree; recorded in
  rules.md §12.
- Known trade-offs kept as-is for now (accent-button contrast, View Transitions/scroll-driven
  fallbacks). See design-system.md §10 and open-questions.md.
