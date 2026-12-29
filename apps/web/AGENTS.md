# @armin/web

TanStack Start + React + Base UI web client and `/docs` site. Read `apps/web/README.md` for proxy routes and build details, `PRODUCT.md` for copy/UX tone, and `DESIGN.md` for visual rules.

## Feature Slices & Layout

- Organize domain code vertically under `src/features/<domain>/` (`review`, `graph`, `cards`, `decks`, `settings`, `anki-import`, `docs`, `landing`, `site`, `sandbox`). Keep components, hooks, workers, and feature CSS colocated inside the slice.
- Keep `src/components/ui/` strictly for reusable Base UI primitives and `src/lib/{data,auth,media,keybindings}/` for cross-feature infrastructure. Folders under `src/` are capped at 25 files (45 for `components/ui`) by `scripts/guardrails.mjs`.
- Look up existing feature files, routes, query factories, tokens, UI primitives, and keyboard shortcut IDs in `docs/surface-index.md` before adding new ones.

## UI, Dialogs & Styling Rules

- Use Base UI primitives in `src/components/ui/` (never `@radix-ui/*`) and `<Tooltip>` instead of native HTML `title` attributes (enforced by lint).
- Use `ConfirmDialog` and `FormDialog` from `@/components/ui/confirm-dialog` for confirmation and form modals. Keep dialog action labels static and show progress with `Button`'s `busy` prop.
- Don't write explicit return types on React components or local helpers unless needed for exports or inference.
- On study screens (`src/routes/_app/**`, `src/features/**`, `src/components/**`), use semantic tokens from `src/styles/tokens.css` (`bg-bg`, `bg-surface`, `text-ink`, `text-muted`, `border-border`, `bg-accent`, `shadow-overlay`). Never use raw color literals, default Tailwind palette colors (`bg-blue-500`, `text-gray-400`), decorative gradients, or non-semantic shadows (`shadow-md`, `shadow-lg`) (enforced by `scripts/guardrails.mjs`).

## Data & Boundaries

- Import only `@armin/core/*`, `@armin/backend/api`, and `@armin/backend/types` from workspace packages.
- Never import `useQuery`/`useMutation`/`useAction` from `convex/react` (enforced by lint). Use query/prefetch factories in `@/lib/data/queries` and `useArminMutation` from `@/lib/data/use-armin-mutation` (which handles `StaleError` and error/success toasts consistently).
- Update `src/content/docs/reference/mcp-server.mdx` in the same change whenever MCP tools change.
- Do not hand-edit `src/routeTree.gen.ts` or `src/components/brand-paths.ts`.

## Verification

- Fast inner loop: `pnpm check:web` or `pnpm check:changed`. Full check: `pnpm check` and `pnpm --filter @armin/web build:cloudflare`.
- Visual inspection: open `/dev/sandbox` in `pnpm dev` (dev-only fixture page with Armin Light, Armin Dark, Flexoki, and Monokai, stripped from prod builds) or seed states with `pnpm worktree:seed -- --preset <name>`.
