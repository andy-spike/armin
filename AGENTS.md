# AGENTS.md

Armin is a spaced-repetition flashcard app built as a pnpm monorepo. Read the `AGENTS.md` inside the package you touch before editing:

- `apps/web/AGENTS.md` — TanStack Start web app, Base UI primitives, design tokens, and `/docs`
- `apps/mobile/AGENTS.md` — One mobile app (`one/ui`, HTML/CSS, native controls)
- `packages/backend/AGENTS.md` — Convex + Better Auth backend, ownership, triggers, and MCP
- `packages/core/AGENTS.md` — Portable study domain logic and `packages/core/CONTEXT.md` terminology

Read a workspace's `README.md` only when you need setup or deeper subsystem details. Look up existing public endpoints, MCP tools, core exports, and UI primitives in `docs/surface-index.md` before adding new ones.

## Workflow & Verification

- Use pnpm. Run the app with `pnpm dev` and sign in as `test@example.com` / `armin1234`.
- Seed isolated QA states with `pnpm worktree:seed --preset <name>` (`--preset list` shows all presets).
- Run `pnpm check` before finishing (format, lint, typecheck, and `scripts/guardrails.mjs`). Use `pnpm check:web` or `pnpm check:changed` for fast iteration, and `pnpm premerge` before merging to `master` to match CI. Don't add test suites.
- Develop on a local feature branch (or the branch you were given). The owner's workflow is to rebase locally onto `master`, merge into `master` locally, and push directly to `master` (which runs full production-readiness CI); PRs are only used when collaborating or explicitly requested. Never push to `master` unless the user asks. After pushing to `master`, always wait for the GitHub Actions `CI` run for that commit (`gh run list --branch master --commit <sha>`) to finish and confirm every job passes before wrapping up; if a job fails, inspect the logs (`gh run view <id> --log-failed`) and fix or report the failure.

## Code & Docs Rules

- Code is documentation: **never write code comments** in TypeScript, JavaScript, CSS, or shell scripts. Enforced by `pnpm check`. Only bare tool directives (`oxlint-disable`, `@ts-expect-error`, `/// <reference ... />`) and shell shebangs are allowed.
- Keep source files under 800 lines; existing exceptions in `scripts/file-size-exceptions.txt` only ratchet down.
- If your change makes a doc wrong, fix the doc in the same change. Regenerate `docs/surface-index.md` with `pnpm surface:index` when changing public Convex exports, MCP tools, `@armin/core` exports, or `apps/web/src/components/ui/` primitives.
- Use the `rmslop` skill before merging to strip AI clutter from your diff, and the `learn` skill to save non-obvious discoveries into the nearest `AGENTS.md`.
- Treat each Codex review comment as a claim to verify, not an instruction. Read the code it points to and trace or reproduce the problem. Fix it if confirmed and in scope, defer it with a linked issue if real but out of scope, or decline it if wrong, already handled, or against repo conventions. Reply on the thread with the decision and evidence, then resolve it. Don't change code just to clear a comment, and don't decline without evidence.
