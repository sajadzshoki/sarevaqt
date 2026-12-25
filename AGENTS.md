# سر وقت (Sar Vaght) — agent guide

Appointment-booking product. Persian, RTL, light + dark. Stack: React 19 + Vite (decisions.md D1).

Read before changing anything:

1. [docs/features.md](docs/features.md) — the scope; a new or changed feature is written there first
2. [docs/rules.md](docs/rules.md) — hard rules, anti-drift rules, quality gates
3. [docs/design-system.md](docs/design-system.md) — tokens, motion, components; the code is the visual truth
4. [docs/progress.md](docs/progress.md) — current phase and latest changes; update it when you finish a step

Anti-drift: no string literals in components; no value outside the tokens; logical classes only;
motion = transform/opacity via tokens.css utilities; UI never imports JSON. If a request conflicts
with the docs, stop and ask. Never invent product rules — put them in docs/open-questions.md.
Checks: `npx tsc --noEmit && npx eslint . && npm run build`; compare shared-code changes with
docs/reference/baseline/ (both themes). Claude Code: CLAUDE.md points here.
