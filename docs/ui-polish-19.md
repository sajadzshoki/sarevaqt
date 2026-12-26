# 19-point UI polish

**Date:** 2026-12-24  
**Scope:** Front-end presentation and interaction changes only. Existing backend, payment,
 publication, legal-deployment, store-account, and physical-device boundaries remain unchanged.

This document is the docs-first acceptance checklist for the requested 19-item pass. An item is
not considered complete until its behavior is checked in the browser at **390px** in both
**light and dark** themes. Verification screenshots and reports are kept as untracked artifacts,
not committed application assets.

## Acceptance checklist

1. **Home hero:** keep the words «سر وقت» together on one line and render them in orange.
2. **Input placeholders:** never repeat the field title; show a concrete example of the expected
   value instead. Apply the same rule to other inputs.
3. **Business management home:** redesign the quick-access cards with a more three-dimensional,
   lively presentation.
4. **Staff page:** show staff as cards with phone numbers and an add-staff button. Tapping a card
   opens that staff member's detail page with bookings, income, and information.
5. **Business search:** returning from a business detail preserves the same scroll position and
   filters without jumping to the top.
6. **Business bottom navigation:** remove “packages”; keep the packages page reachable from the
   management dashboard.
7. **Home category cards:** use identical, color-free cards in a grid, slightly smaller than before.
8. **Login:** render the code/password tabs as flex rows containing both icon and text.
9. **OTP boxes:** remove oversized placeholders; leave them empty or use only a small muted `0`.
   Other inputs follow item 2.
10. **Profile → App → Theme:** tapping the row toggles the theme.
11. **Logout:** use a filled red button, open a confirmation modal without replacing section
    content, and make the modal's confirm button red.
12. **Business cards:** make the logo smaller and align it with the title only, not the whole text
    block.
13. **Home:** mix section types and order (for example, best in a category, nearby, best overall,
    then another banner) to avoid a monotonous page.
14. **Profile:** when the user has a business, place “enter my business” above the App section.
15. **Profile → Support:** open an FAQ page showing the support phone number. FAQ items and phone
    are managed in the admin panel.
16. **About the business:** use a textarea in both business settings and business creation.
17. **Favorites:** display business cards in a two-column grid.
18. **Business cards:** list truncated services and show an open-now badge.
19. **Error state:** center the shared “something went wrong, try again” state horizontally
    everywhere through the shared component.

## Verification record

The final report must give a pass/fail result for every number and include a screenshot for each
item in light and dark mode at 390px. Any deferred or unverified item must be reported explicitly
rather than inferred from a code inspection.
