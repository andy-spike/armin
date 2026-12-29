---
name: learn
description: Extract non-obvious codebase discoveries from the current session into the nearest AGENTS.md file.
---

Capture only non-obvious discoveries from this session so future agents avoid repeating the same mistakes.

Place each learning in the closest `AGENTS.md` to the relevant code:
- Repo-wide workflow or tooling -> `AGENTS.md`
- Web app UI, routing, or docs -> `apps/web/AGENTS.md`
- Mobile One app -> `apps/mobile/AGENTS.md`
- Convex backend, auth, or MCP -> `packages/backend/AGENTS.md`
- Shared study logic or Anki converter -> `packages/core/AGENTS.md`

Include only:
- Hidden couplings (files that must change together)
- Non-obvious constraints, flags, or error causes
- Architectural invariants not obvious from reading one file

Never include:
- Obvious framework behavior or facts already in an `AGENTS.md`
- Brittle `file:line` references (rejected by `scripts/guardrails.mjs`)
- Verbose explanations (keep each entry to 1–2 lines)

Keep every `AGENTS.md` file under 4 KiB and run `pnpm check` after editing.
