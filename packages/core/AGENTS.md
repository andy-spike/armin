# @armin/core

Portable study domain logic shared by `@armin/web`, `@armin/mobile`, and `@armin/backend`.

## Rules

- **Strict terminology:** Follow `packages/core/CONTEXT.md` for all domain names (`deck`, `flashcard`, `review unit`, `concept card`, `template`, `variant`, `prerequisite`, `frontier`, `bury`, `secured`, `earned access`, `locked`, `archived`). Never introduce avoided synonyms like `note`, `card` (for review unit), `suspend`, or `tree`.
- **Zero runtime dependencies on host environments:** Never import `node:*`, `convex/*`, `@armin/backend/*`, `react`, or browser DOM globals (enforced by lint).
- **Scheduling & prerequisite invariants:** FSRS scheduling runs via `ts-fsrs` v6 (`src/scheduler.ts`). Earned prerequisite access is permanent once unlocked or studied; later prerequisite lapses never re-lock a dependent flashcard.
- **Explicit subpath exports:** Register new public modules in `packages/core/package.json` `exports`, then run `pnpm surface:index`.
- **Anki converter kit:** Changes under `src/anki/` affect the bundled converter kit; run `pnpm anki:kit` and verify with `pnpm anki:kit:verify`.
