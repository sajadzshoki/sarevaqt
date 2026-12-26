# سر وقت (Sar Vaght) — agent guide

Appointment-booking product. Persian, RTL, light + dark. Stack: React 19 + Vite (decisions.md D1).

## Questions and defaults

Stop and ask only about money, refunds, permissions, user data or privacy, or changes that are
costly to reverse. For everything else choose a sensible default, record it in
[docs/decisions.md](docs/decisions.md), and continue. Ask all questions once, at the start of a
phase, and list them in your report with your recommendation.

Read before changing anything:

1. [docs/features.md](docs/features.md) — the scope; a new or changed feature is written there first
2. [docs/rules.md](docs/rules.md) — hard rules, anti-drift rules, quality gates
3. [docs/design-system.md](docs/design-system.md) — tokens, motion, components; the code is the visual truth
4. [docs/progress.md](docs/progress.md) — current phase and latest changes; update it when you finish a step

Anti-drift: no string literals in components; no value outside the tokens; logical classes only;
motion = transform/opacity via tokens.css utilities; UI never imports JSON. Follow the question
rule above when a request conflicts with the docs. Never invent product rules: blocking questions
go to docs/open-questions.md; non-blocking defaults go to docs/decisions.md.
Checks: `npx tsc --noEmit && npx eslint . && npm run build`; compare shared-code changes with
docs/reference/baseline/ (both themes). When a related item changes, update
`docs/launch-checklist.md` with its inspected status and path/note; UI/mock-only items remain `[~]`.
Claude Code: CLAUDE.md points here.
