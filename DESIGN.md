---
name: Armin
description: Explain it, then let people try it. Poster inks and working demos for a flashcard app that teaches in order.
colors:
  brand-ink: "#141414"
  brand-white: "#ffffff"
  brand-concrete: "#c9ccca"
  brand-pale: "#eceeed"
  brand-magenta: "#ff2e88"
  brand-yellow: "#ffe100"
  brand-blue: "#0a6cff"
  paper: "oklch(0.987 0.012 95)"
  bg-2: "oklch(0.948 0.012 95)"
  ui: "oklch(0.914 0.012 95)"
  ui-2: "oklch(0.884 0.012 95)"
  ui-3: "oklch(0.854 0.012 95)"
  ink: "oklch(0.16 0.006 60)"
  muted: "oklch(0.52 0.01 95)"
  accent: "oklch(0.52 0.08 180)"
  accent-deep: "oklch(0.44 0.075 180)"
  accent-tint: "oklch(0.94 0.025 180)"
  on-accent: "oklch(0.987 0.012 95)"
  again: "oklch(0.48 0.14 25)"
  hard: "oklch(0.52 0.14 45)"
  good: "oklch(0.52 0.11 120)"
  easy: "oklch(0.45 0.12 250)"
typography:
  brand-headline:
    fontFamily: "Sofia Sans Variable, system-ui, sans-serif"
    fontSize: "clamp(2rem, 3.35vw, 2.875rem)"
    fontWeight: 600
    lineHeight: 1.16
    letterSpacing: "-0.02em"
  brand-heading:
    fontFamily: "Sofia Sans Extra Condensed Variable, Arial Narrow, sans-serif"
    fontSize: "2.125rem"
    fontWeight: 950
    lineHeight: 0.95
    letterSpacing: "-0.015em"
  brand-body:
    fontFamily: "Sofia Sans Variable, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  display:
    fontFamily: "Source Serif 4, Georgia, Times New Roman, serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Source Serif 4, Georgia, Times New Roman, serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 500
    lineHeight: 1.35
    letterSpacing: "normal"
  body-lg:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  body:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.005em"
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  xl: "16px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "36px"
  button-primary-hover:
    backgroundColor: "{colors.accent-deep}"
    textColor: "{colors.on-accent}"
  button-outline:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "36px"
  button-ghost:
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "36px"
  button-destructive:
    backgroundColor: "{colors.again}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "36px"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "36px"
  state-chip:
    rounded: "{rounded.sm}"
    padding: "2px 8px"
    textColor: "{colors.ink}"
  sidebar:
    backgroundColor: "{colors.bg-2}"
    textColor: "{colors.muted}"
    width: "256px"
  sidebar-item-active:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "32px"
  review-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "48px"
---

# Design System: Armin

Armin has two registers. **Brand** covers everything outside the study app: the landing page, pricing, the legal pages, signing in and up, full-page messages, the docs site, emails, and social cards. **App** covers the screens people study in, and stays quieter.

The brand register is built. The app still runs on the earlier Flexoki tokens in Part 2 and will move to a calmer version of the brand.

# Part 1: Brand

## 1. The idea

**Explain it, then let people try it.** Every page works like a good manual: each section says one true thing about Armin in plain words and puts a small working demo of it beside the text. Nothing is there only to impress.

**Ink is memory.** What you know prints solid. What you're forgetting breaks into dots that shrink until you review it again. The hero shows it: the answer on the card fades and comes back in step with the memory line below it.

The look comes from street posters: flat inks, heavy condensed headings, paper cut by hand, and a brushed logo.

## 2. Color

Flat inks. No gradients, no transparency effects, no soft shadows.

| Role                       | Light     | Dark      |
| -------------------------- | --------- | --------- |
| Ground                     | `#eceeed` | `#141414` |
| Text and primary button    | `#141414` | `#ffffff` |
| Secondary text             | `#4b504d` | `#a7aca9` |
| Sheets: cards, code, input | `#ffffff` | `#222423` |
| Lines                      | `#aeb3b0` | `#4a4e4c` |

**Magenta** `#ff2e88` marks the one thing to notice: the promise in the headline, the active tab, what you can act on now. **Yellow** `#ffe100`, **blue** `#0a6cff`, and **concrete** `#c9ccca` only carry meaning:

| Meaning      | Color                                                    |
| ------------ | -------------------------------------------------------- |
| Card states  | Ready: magenta. Learned: yellow. Locked: grey            |
| Rating tones | Again: magenta. Hard: yellow. Good: blue. Easy: concrete |
| Answers      | Hidden: solid text color. Revealed: yellow               |

Text on magenta, yellow, and concrete is always ink, and always white on blue. Color never speaks alone: every state is also written in words. Magenta is too light for small text on the light ground, so use it behind ink or as an underline.

Both themes are first class. The page follows the visitor's system until they press the sun or moon in the header, and that choice carries into the app.

## 3. Type

- **Headings and controls that switch something:** Sofia Sans Extra Condensed, 800 to 950, uppercase.
- **Everything else:** Sofia Sans, 17px and up. The headline is Sofia Sans too, in sentence case.
- **Code and card source:** JetBrains Mono. Only for text someone would type.

## 4. Layout

- One column of sections split by hairlines, at most 1200px wide.
- **A section** (`Band`) has the explanation on the left, 260px wide: heading, two or three short paragraphs, one link to its guide. The demo takes the rest.
- **A demo** opens with one line: what you're looking at, then a magenta arrow and what to press (`Prompt`). Next comes a status line that says in words what just happened, then the picture, then the controls.
- The hero has one job: create an account or sign in. Setting up an assistant, importing, and prices come later on the page.
- On the right, a flashcard sits on top of a chart called "Your memory of this card". Together they explain spaced repetition. **Reviewing the card is what moves the line.** Black is forgetting: it only falls. Magenta is reviewing: the button, the jump, and the check mark under it.
- **The chart's scale is written in words** at its right edge, where the dot always is: "you know it" at the top and "right before you forget" beside the dotted magenta band. The dot moves between those two phrases, and the one it's near is darker. Label a chart on its own edge like this; don't float a tag over it.
- **Time is compressed, not to scale.** Every review keeps its own mark and label on the axis, and each stretch is clearly longer than the one before: about 1.7 times, where the real days grow about 4 times. At true scale the first reviews vanish, and the point is to see all of them drifting apart. That's why every stretch carries its length in words. The latest moment stays near the right edge and the view zooms out as time passes.
- **The dotted line is the same curve, carried on.** It shows what forgetting would have done without the review, so it leaves the band at the same slope and fades out before the axis. Every review lands on the middle of the band.
- **Every review plants a flag.** The magenta jump grows past the curve into a pole, and a flag opens on it: "just reviewed" while it's new, then "reviewed". It says in words what moved the line. All flags on screen carry the same word, shortened to "review" when the narrowest stretch can't fit more.
- The band's ends fade by shrinking its dots over 46px, never with transparency, so it stays halftone.
- The only numbers there are how long the memory lasts between reviews: 2 days, 11 days, 46 days, 5 months. Don't add dates or percentages; two ways of counting next to each other don't add up for a reader.
- The ratings section starts at day 0 with a card nobody has seen, says the day in large type, and puts each wait at the end of its bar.
- The header carries the symbol and the wordmark. Don't repeat the logo in the hero.
- Under 66rem the copy column narrows. Under 44rem the demo goes below the text.

### Pages

All of them share one shell, `SitePage` in `components/site/`: header, footer, and theme button. Colors live in `styles/brand.css`, which the docs site imports too.

- **Headline** (`Headline`): one plain sentence, then a promise on a magenta strip. "Sign in. **See what stuck.**" Only the strip can joke, and never about the reader. Pages with nothing to promise skip it.
- **Pricing:** two sheets of paper with the prices, then a slider that says which plan fits a number of cards, then one section per part of the comparison.
- **Legal:** each heading of the Markdown file becomes a section with its title on the left, and the title stays in view while you read. Never restyle the wording.
- **Signing in and up** (`AuthLayout`): headline on the left, the form on a sheet on the right. Fields sit on the ground color with a thick line under them. An error is ink on magenta.
- **Full-page messages** (`SiteMessage`): what happened, what it means, and one or two buttons. Use it when there's no form.
- **Page not found:** a flashcard whose answer, "404", has almost faded away. Ink is memory, and we don't remember that page.
- **Docs:** same type and colors, quieter. The current page has the magenta strip in the sidebar; links are ink with a magenta underline.

## 5. Materials

- **Halftone:** dots drawn on a canvas by `printDots`. A dot's size always stands for a number, usually the chance of remembering. Never put text over dots without a solid label behind it.
- **Cut paper:** `--site-rough` gives strips, buttons, and tags their uneven edges. No rounded rectangles.
- **Brush:** the logo, and the underline below the active tab. Nothing else is painted.

## 6. Logo

The wordmark is brushed. The symbol is its "a" with an eye that doesn't quite believe you. Files, sizes, and rules are in [design/logo/README.md](design/logo/README.md).

## 7. Motion

Motion shows a change; it never makes anyone wait.

- The page scrolls normally. Nothing is pinned and nothing is tied to the wheel.
- One thing moves on its own, once: when the hero's card comes into view, the memory falls and the page presses **Review it** twice, about 7s in all. The button is seen going down before the line jumps. Then it stops at the third review and waits for the visitor, while the button and the dot pulse together three times.
- **A review is one gesture, not a queue.** On the press, everything starts at once: the dot springs up (0.48s, a slight overshoot), ink sweeps back through the answer from the button's side (0.6s), a ring marks the spot on the band, and the check stamps itself on the axis. The flag opens as the dot reaches the top (from 0.23s), because it's the result. Time starts moving again at 0.24s, before the jump has settled.
- **Time has weight.** It eases into each stretch and slows down before the next review. Nothing in the chart moves at a constant speed or stops dead.
- **Start over** rewinds the same path in 0.85s. It never cuts back to the start.
- A press always answers at once. If the memory is still falling, time speeds up smoothly to the review instead of ignoring the press. After the first press, the page never presses for the visitor again.
- Presses, hovers, and color changes take 0.12 to 0.25s with `--ease-out`.
- With reduced motion, the hero starts at the third review, and each press goes straight to the next one.

## 8. Facts

Every number and claim must match the app. Chances and intervals come from the real scheduler with the default settings (`landing/memory.ts`), plan limits and prices from `@armin/core/plans`, and the typed-answer demo uses the app's own check. What an assistant can do and what an Anki import keeps follow the guides in `apps/docs`; change them together.

Examples lean on memory and machine learning. Check that they're true.

## 9. Do and don't

Do:

- Give each section one idea and a demo that proves it.
- Tell people what to press.
- Prefer a working control to an illustration.

Don't:

- Use graffiti fonts, drips, spray effects, or gradients.
- Put a small label above a heading.
- Add a color, or use one without its meaning.
- Repeat a claim another section already makes.

# Part 2: App

The study screens stay calm. The new logo is in place; colors and type below are still the Flexoki set.

### Colors

The app uses the Flexoki light base ramp on warm paper, with cyan accent and reserved study semantics.

#### Paper & UI ramp

- **Paper** (`oklch(0.987 0.012 95)`): page background, review card, inputs.
- **Bg-2** (`oklch(0.948 0.012 95)`): sunken fills, hover rows, due-today bar.
- **Ui / Ui-2 / Ui-3**: border steps for dividers, input strokes, hover borders.

#### Ink

- **Ink** (`oklch(0.16 0.006 60)`): primary text (~Flexoki black).
- **Muted** (`oklch(0.52 0.01 95)`): labels, placeholders (≥4.5:1 on paper).

#### Accent

- **Accent** (`oklch(0.52 0.08 180)`): primary buttons, focus rings, active nav, due counts.
- **Accent Deep**: hover on primary.
- **Accent Tint**: selection, icon circles, input focus glow.
- **On-accent**: paper-toned text on filled accent and rating buttons.

#### Study semantics (reserved)

- **Ratings (filled):** Again (red), Hard (orange), Good (green), Easy (blue). Flexoki 600 values in OKLCH.
- **Card states (soft chips):** pale bg + dark same-hue text, always labelled.

#### Named Rules

**Reserved-Semantics Rule.** Rating hues are for review meaning only. Brand accent is cyan, never a rating color.

**Warm-Paper Rule.** The page is warm cream paper. Warmth lives in the field and ink, not in decorative tinted panels.

### Typography

**Display:** Source Serif 4 (page titles, deck names, dialog titles)
**Body / UI:** Inter
**Mono:** JetBrains Mono (code, keyboard hints, progress counts)

#### Hierarchy

- **Display** (600, 1.75rem): "Decks", deck names.
- **Headline** (600, 1.25rem): dialog titles, "All caught up".
- **Title** (500, 1.25rem): card front in review (sans).
- **Body Large** (400, 1.125rem): card back answer.
- **Body** (400–500, 0.875rem): UI text, list rows. Prose capped at ~70ch.
- **Label** (500, 0.75rem): chips, meta.
- **Mono** (400, 0.8125rem): code, `(space)`, `1 / 3`.

**Serif-for-display rule.** Headings use serif; card content and controls stay sans.

### Elevation

Flat by default. Tonal paper steps and hairline borders define structure.

- **Overlay** only: dialogs, dropdowns, toasts (`shadow-overlay`).
- Review card: hairline `ui-2` border, no resting shadow.

### Components

#### Buttons

- **Primary:** accent fill, on-accent text. Hover → accent-deep.
- **Outline:** paper surface, ui-2 border; hover fills bg-2.
- **Ghost:** hover fills bg-2.
- **Focus:** 2px accent ring, 2px offset.

#### Navigation

- Left sidebar on bg-2 with a hairline right border, no glass blur. 16rem wide;
  collapses to a 3rem icon rail with the panel button beside the wordmark or `[`.
  The open/closed state is saved in a cookie and rendered on the server, so it
  never flashes on load.
- Order: Review (the main action), then Decks, Browse, and Stats; then "Your decks"
  (each deck with its due count). Review, the main pages, and the "Your decks"
  label stay pinned; only the deck list scrolls. The footer lists Import from
  Anki, AI setup, and the theme switch, then a ruled-off account row. Import lives
  here, not on the Decks page header.
- Rows: muted text, hover fills ui and turns ink. The current route is a paper
  row with ink text and an accent icon.
- Counts are quiet tabular figures. Review's due count turns accent (accent-tint
  fill, accent-deep text) when cards are due; the rail shows it as an accent dot.
- Motion: width animates 240ms ease-out-quart; labels fade over 150ms (75ms late
  when expanding, immediately when collapsing). Footer rows keep their size in
  both states.
- Account menu opens above the account row; in the rail it opens beside the
  avatar. It holds Settings and Sign out. Right-click the theme row to pick Light, Dark,
  or System.
- Below 768px: a 48px paper top bar with the menu button and wordmark, and the
  sidebar slides in from the left as a sheet.
- Brand: the eye mark and the brushed wordmark, both in ink.

#### Deck list

- Ruled rows (`divide-y`), not floating card grids.
- Serif deck names; sans metadata.

#### Review card (signature)

- Centered, max ~52ch, hairline border, generous padding.
- Sans card front/back; accent "Show answer" primary.
- Rating grid: Flexoki semantic fills, paper text, mono intervals.

### Do's and Don'ts

#### Do:

- Use Flexoki warm paper + ink ramp for 90% of surfaces.
- Use cyan accent sparingly for primary action, focus, active nav.
- Keep FSRS colors in rating grid and state chips only.
- Use serif for headings, sans for card content.
- Keep focus rings visible (keyboard-first).

#### Don't:

- Pure white `#fff` cards on cool-gray paper.
- Clay/petrol or generic SaaS blue-gray palettes.
- Identical floating card grids for deck lists.
- Shadows on list rows or review card at rest.
- Gradient text, side-stripe borders, decorative glass.
