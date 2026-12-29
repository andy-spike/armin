# @armin/backend

Convex + Better Auth backend for Armin. Read `packages/backend/README.md` for billing, concept generation, Anki import, and deployment environment variables.

## Security & Ownership Invariants

- Ownership always comes from the authenticated session's library (`convex/model/access.ts`: `getViewer`, `readableLibrary`, `writableLibrary`, `owned`, `ownedOrFail`), never from a client-supplied account or library ID. A foreign ID must behave as "not found".
- Every exported public `query`, `mutation`, and `action` must enforce access control through `model/access.ts` (or a file-local helper that calls it), unless explicitly allowlisted in `scripts/guardrails.mjs`.
- Never call `storage.getUrl()` (enforced by lint). Serve media only through authenticated routes in `convex/http.ts`.
- Assistant MCP calls re-check grant, audience, scopes, active library, and connection in one transaction; agent tokens never impersonate users in first-party functions.

## Mutations, Triggers & Queries

- Always import `mutation` and `internalMutation` from `convex/functions.ts`, never from `_generated/server` (enforced by lint).
- Never write directly to `flashcardSummaries` or `deckCounters` outside trigger/cleanup owners (enforced by lint); triggers in `convex/model/summaries.ts` maintain them before commit.
- Mutations that create, rate, or undo take a client `requestId` for idempotent retries; edits check expected version and return conflict on stale writes.
- Time-dependent queries take a `now` argument updated only when `review.status` reports `refreshAt` changing; never poll on fixed intervals.
- Keep all study mutations within Convex per-function limits using bounded cleanup batches (`convex/deletion.ts`, `convex/maintenance.ts`) and deck caps from `@armin/core/plans`.

## Generated Code & Sync

- Run `pnpm --filter @armin/backend codegen` after schema or function signature changes and commit `convex/_generated/`.
- Run `pnpm surface:index` after adding, renaming, or removing exported Convex functions or MCP tools.
- When changing MCP tools in `convex/mcp.ts` or `convex/model/agentImportTools.ts`, update `apps/web/src/content/docs/reference/mcp-server.mdx` in the same change.
