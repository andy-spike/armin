# Armin mobile

Built with [One](https://onestack.dev/) (React, portable HTML/CSS, `one/ui`, and `One.*` device services). Convex, Better Auth, `@armin/core`, `@armin/backend`, and KaTeX (loaded on demand) are wired in:

- `lib/env.ts`: reads `ONE_PUBLIC_CONVEX_URL` and `ONE_PUBLIC_CONVEX_SITE_URL`.
- `lib/one-auth-plugin.ts`: native Better Auth client plugin backed by `One.SecureStore` (chunked for Keychain/Keystore), `One.Browser.openAuthSession`, and the `armin://` scheme.
- `lib/auth-client.ts`: exports `authClient` and `convexToken()`.
- `lib/appearance.ts`: the account's synced theme (`api.appearance`), cached on the device and applied as CSS variables by `components/ThemeRoot.tsx`.
- `lib/convex.tsx`: exports `convex` (`ConvexReactClient`) and `AppProviders` (`ConvexBetterAuthProvider`), mounted in `routes/_layout.tsx` and `routes/_layout.web.tsx`.

## Prerequisites

Install the standalone `one` CLI once (macOS Apple Silicon or Linux `x64`/`arm64`):

```bash
curl -fsSL https://onestack.dev/install.sh | sh
```

The `one` npm package in `package.json` provides TypeScript presets (`one/tsconfig/app`, `one/tsconfig/web`) and delegates CLI commands to `~/.local/bin/one`.

## Development

From the repository root:

```bash
pnpm dev:mobile                       # One dev server (web preview with hot reload)
pnpm dev:ios                          # iOS Simulator (Apple Silicon macOS + Xcode)
pnpm --filter @armin/mobile dev:macos # macOS desktop app (Apple Silicon macOS)
```

Or directly inside `apps/mobile/`:

```bash
one dev
one dev --target ios-simulator
one dev --target macos
```

## Android notes

Checked against One 3.26 on an emulator:

- Open dialogs with `components/AppDialog.tsx` and overflow menus with `components/ActionMenu.tsx`. On Android they draw themselves instead of using Material's sheet and popup, which take their colors from the wallpaper. `components/DialogStage.android.tsx` renders open dialogs above the navigator, because One misplaces touches on a `Portal` declared inside a scrolled page.
- `Image` from `one/ui` ignores `className`, so size it with `style`. Without a size it draws at full resolution and gets cropped.
- Native text fields always use the system font.
- Signed-out screens can't use `useQuery`: the Convex client waits for a session. Use `useAuthFeatures()` from `lib/auth-features.ts`.
- Every signed-in route exports `ErrorBoundary` from `components/ScreenError.tsx`. Without it, one failed query freezes the whole app.

## Native builds

```bash
pnpm --filter @armin/mobile build:ios            # iOS Simulator app (macOS)
pnpm --filter @armin/mobile build:android        # Android ARM64 APK (Linux x86_64 + Android SDK)
pnpm --filter @armin/mobile build:android:x86_64 # Android x86_64 emulator APK (Linux x86_64)
pnpm --filter @armin/mobile build:linux          # Linux GTK app (Linux x86_64)
```

## Local backend configuration

`pnpm dev:setup` writes `apps/mobile/.env.local` with the local Convex deployment URLs on this machine's LAN IPv4 address:

```bash
ONE_PUBLIC_CONVEX_URL=http://<lan-ip>:3210
ONE_PUBLIC_CONVEX_SITE_URL=http://<lan-ip>:3211
```

## Verify changes

```bash
pnpm check
pnpm --filter @armin/mobile check
pnpm --filter @armin/mobile build
```

`one check` validates portable HTML, JSX, CSS, platform imports, and TypeScript across targets and keeps `.one/docs/` and `.one/types/` current.
