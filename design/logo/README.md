# Armin logo

The wordmark is "armin" painted with a dry brush. The symbol is its "a" with an eye under a heavy lid: it's listening, but it doesn't quite believe you know the answer. Both come from the brush in [`design/brand`](../brand/README.md).

Every file here is generated. Change the scripts, not the SVGs.

## Files

| File                                | Use                                                                |
| ----------------------------------- | ------------------------------------------------------------------ |
| `svg/armin-icon.svg`                | Primary icon: ink symbol on magenta. App icons, avatars.           |
| `svg/armin-icon-ink.svg`            | White symbol on ink, for one-color use.                            |
| `svg/armin-icon-yellow.svg`         | Ink symbol on yellow, when magenta is already the ground.          |
| `svg/armin-icon-64.svg`             | Tuned for 48–64 px.                                                |
| `svg/armin-icon-32.svg`             | Tuned for 32 px: larger eye, heavier stem.                         |
| `svg/armin-icon-16.svg`             | Tuned for 16 px: smooth edges, bigger pupil.                       |
| `svg/armin-adaptive-foreground.svg` | Android adaptive icon foreground, inside the 66% safe zone.        |
| `svg/armin-mark.svg`                | Bare symbol, no square, for 48 px and above.                       |
| `svg/armin-mark-small.svg`          | Bare symbol for 16–32 px. The web UI and docs render this drawing. |
| `svg/armin-wordmark.svg`            | Wordmark. `fill="currentColor"`; the only source of the word.      |
| `svg/armin-lockup-light.svg`        | Icon and wordmark on concrete.                                     |
| `svg/armin-lockup-dark.svg`         | Icon and wordmark on ink.                                          |

## Rules

- Never set "armin" in a font as the logo. Use `armin-wordmark.svg`, a lockup, or `<ArminWordmark>` in the web or mobile app.
- Pick the icon drawing for its rendered size. Don't scale the primary icon down to a favicon.
- The bare symbol is one color, so the ground shows through the eye. Use ink on light grounds and white on dark ones.
- Keep clear space of at least a quarter of the icon side.
- Colors: ink `#141414`, white `#ffffff`, magenta `#ff2e88`, yellow `#ffe100`, concrete `#c9ccca`.

## Where it is used

| Destination                                            | Source                           |
| ------------------------------------------------------ | -------------------------------- |
| `apps/web/public/favicon.ico` (16, 32, 48 px)          | `armin-icon-16/32/64.svg`        |
| `apps/web/public/apple-touch-icon.png` (180 px)        | `armin-icon.svg`                 |
| `apps/web/src/components/brand-paths.ts` → `brand.tsx` | small mark and wordmark geometry |
| `apps/mobile/components/brand-paths.ts` → `Brand.tsx`  | small mark and wordmark geometry |
| `apps/mobile/assets/icon.png` (1024 px)                | `armin-icon.svg`                 |
| `apps/mobile/assets/adaptive-icon.png` (1024 px)       | `armin-adaptive-foreground.svg`  |
| `apps/mobile/assets/favicon.png` (48 px)               | `armin-icon-64.svg`              |
| `plugins/armin/assets/logo.png` (512 px)               | `armin-icon.svg`                 |

`apps/mobile/one.config.ts` puts `icon.png` on the iOS home screen and the splash screen, and `adaptive-icon.png` over magenta on Android.

## Regenerating

From the repository root:

```bash
# 1. All SVGs and both brand-paths.ts files (needs uv):
uv run --with shapely python design/logo/scripts/generate.py

# 2. PNG and ICO files (needs rsvg-convert and ImageMagick):
design/logo/scripts/export.sh

# Optional: contact sheet of the icon family and lockups at real sizes.
design/logo/scripts/preview.sh
```
