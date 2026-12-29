# Archived: review-checklist verification snapshot (2026-12-24)

> Moved here on 2026-12-28 during the Phase 2 documentation cleanup (one commit, revertible).
> Agents do not read `docs/archive/` unless asked. Content below is verbatim unless a note says otherwise.

---

## Current handoff verification (2026-12-24)

- `npx tsc --noEmit`: **PASS**.
- `npx vitest run`: **PASS — 43 test files / 168 tests**.
- `npm run build:preview`: **PASS**; `git diff --check`: **PASS**.
- `npx eslint .`: **FAIL — 536 problems (533 errors, 3 warnings)**. Changed TS/TSX files alone have
  **177 problems (176 errors, 1 warning)**; this is not a clean-lint claim.
- Fresh mock browser checks: corrected current UI script **44 captures** at 390px in both themes;
  BottomNav **26 records**, nav blur **2 themes**, static header **2 themes**, and roles **3 scenarios**.
  Fixed 112px card photos were measured on Home/Search at 360/390/470px; equivalent Favorites
  height coverage is still open.
- Historical markers `AUTH_FINAL_OK`, `HOME_FINAL_OK`, `HOME_CONTROLS_OK`, `NOTIFICATIONS_FINAL_OK`, and
  `API_PRIVACY_BROWSER_OK` belong to earlier passes. The API check used intercepted responses, not a real
  API server, and was not rerun for this handoff.

