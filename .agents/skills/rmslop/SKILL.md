---
name: rmslop
description: Clean AI-generated clutter from the current branch diff before finishing or merging in Armin.
---

Review `git diff master...HEAD` (and any uncommitted changes) and remove AI-generated clutter introduced on this branch.

Check for and remove:
- Any code comments (except required bare tool directives like `oxlint-disable` or `@ts-expect-error`)
- Redundant defensive `try/catch` blocks or re-validation of values already guaranteed by types or schemas
- Unnecessary `as any`, `as unknown`, or chained type assertions
- Single-use wrapper functions or speculative abstractions that obscure straightforward call sites
- Unused imports, dead branches, or files left out of style with their neighbors
- Over-sized diffs that drift outside the task's scope

Run `pnpm check` after cleaning up, and report a brief 1–3 sentence summary of what was removed.
