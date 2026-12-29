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
  bg: "#eceeed"
  bg-2: "#e1e4e2"
  surface: "#ffffff"
  border: "#cfd3d1"
  border-strong: "#aeb3b0"
  ink: "#141414"
  muted: "#4b504d"
  accent: "#141414"
  accent-deep: "#c4004f"
  accent-tint: "#ffdcea"
  on-accent: "#ffffff"
  due: "#ff2e88"
  again: "#c4004f"
  hard: "#6f5a00"
  good: "#0050cc"
  easy: "#4b504d"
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
    fontFamily: "Sofia Sans Extra Condensed Variable, Arial Narrow, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 900
    lineHeight: 0.95
    letterSpacing: "-0.01em"
  action:
    fontFamily: "Sofia Sans Extra Condensed Variable, Arial Narrow, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "normal"
  headline:
    fontFamily: "Sofia Sans Variable, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Sofia Sans Variable, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.375
    letterSpacing: "normal"
  body-lg:
    fontFamily: "Sofia Sans Variable, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 400
    lineHeight: 1.625
    letterSpacing: "normal"
  body:
    fontFamily: "Sofia Sans Variable, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.43
    letterSpacing: "normal"
  label:
    fontFamily: "Sofia Sans Variable, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.33
    letterSpacing: "normal"
  mono:
    fontFamily: "JetBrains Mono Variable, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
rounded:
  none: "0"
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
    rounded: "{rounded.none}"
    padding: "8px 16px"
    height: "36px"
  button-primary-hover:
    backgroundColor: "{colors.accent-deep}"
    textColor: "{colors.on-accent}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "8px 16px"
    height: "36px"
  button-ghost:
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "8px 16px"
    height: "36px"
  button-destructive:
    backgroundColor: "{colors.again}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.none}"
    padding: "8px 16px"
    height: "36px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "36px"
  state-chip:
    rounded: "{rounded.none}"
    padding: "2px 8px"
    textColor: "{colors.ink}"
  sidebar:
    backgroundColor: "{colors.bg-2}"
    textColor: "{colors.muted}"
    width: "256px"
  sidebar-item-active:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "32px"
  review-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "48px"
---

# Design System: Armin

Armin has two registers. **Brand** covers everything outside the study app: the landing page, pricing, the legal pages, signing in and up, full-page messages, emails, and social cards. **App** covers the screens people study in, and stays quieter.

Part 1 covers every page outside the app. Part 2 covers the app, which uses a calmer version of the same brand.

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

All of them share one shell, `SitePage` in `components/site/`: header, footer, and theme button. Colors live in `styles/brand.css`.

- **Headline** (`Headline`): one plain sentence, then a promise on a magenta strip. "Sign in. **See what stuck.**" Only the strip can joke, and never about the reader. Pages with nothing to promise skip it.
- **Pricing:** two sheets of paper with the prices, then a slider that says which plan fits a number of cards, then one section per part of the comparison.
- **Legal:** each heading of the Markdown file becomes a section with its title on the left, and the title stays in view while you read. Never restyle the wording.
- **Signing in and up** (`AuthLayout`): headline on the left, the form on a sheet on the right. Fields sit on the ground color with a thick line under them. An error is ink on magenta.
- **Full-page messages** (`SiteMessage`): what happened, what it means, and one or two buttons. Use it when there's no form.
- **Page not found:** a flashcard whose answer, "404", has almost faded away. Ink is memory, and we don't remember that page.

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

Every number and claim must match the app. Chances and intervals come from the real scheduler with the default settings (`landing/memory.ts`), plan limits and prices from `@armin/core/plans`, and the typed-answer demo uses the app's own check. What an assistant can do and what an Anki import keeps follow the user guide at armincards.app/docs.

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

Same inks, same type, less volume. People spend an hour here, so the app is mostly ground, paper, and ink, and color shows up only when it says something. No cut paper, halftone, or brush: those stay outside.

## 1. Color

This part covers the web app and the mobile app. The values live in `ARMIN_LIGHT_TOKENS` and `ARMIN_DARK_TOKENS` in `packages/core/src/themes.ts`. The web app repeats them as `--armin-*` in `apps/web/src/styles/app-theme.css`, which reaches Tailwind through `styles/tokens.css`. The mobile app repeats them in `apps/mobile/styles/theme.css` and uses them through `tokens` in `apps/mobile/lib/theme.ts`. `pnpm check` fails when a copy differs. Use the token, never the hex.

| Role                                | Token            | Light     | Dark      |
| ----------------------------------- | ---------------- | --------- | --------- |
| Ground                              | `bg`             | `#eceeed` | `#141414` |
| Sidebar                             | `bg-2`           | `#e1e4e2` | `#1b1d1c` |
| Paper: cards, panels, inputs        | `surface`        | `#ffffff` | `#222423` |
| Hover fills, quiet tags             | `surface-sunken` | `#e1e4e2` | `#2b2e2c` |
| Lines                               | `border`         | `#cfd3d1` | `#383c3a` |
| Input and button edges              | `border-strong`  | `#aeb3b0` | `#4a4e4c` |
| Text                                | `ink`            | `#141414` | `#f2f4f3` |
| Secondary text                      | `muted`          | `#4b504d` | `#a7aca9` |
| Primary button, focus ring, charts  | `accent`         | `#141414` | `#f2f4f3` |
| Primary hover, small text that acts | `accent-deep`    | `#c4004f` | `#ff5ca2` |
| Cards waiting for you               | `due`            | `#ff2e88` | `#ff2e88` |

**Magenta means "your turn".** The sidebar's Review button turns magenta when cards are due, and so does the dot beside a deck's due count. Nothing else on a screen gets a magenta fill, except **Again** and the Relearning mark.

**Ratings** keep the colors people saw on the landing page: Again magenta, Hard yellow, Good blue, Easy concrete. Each has its own text token (`on-rate-*`): ink on all of them except blue, which takes white.

**Card states** are always a word plus a color. Chips use the pale version (`*-bg`), and dots and bars use the solid one (`*-mark`).

| State      | Mark    | Chip         |
| ---------- | ------- | ------------ |
| New        | Blue    | Pale blue    |
| Learning   | Ink     | Concrete     |
| Review     | Yellow  | Pale yellow  |
| Relearning | Magenta | Pale magenta |
| Locked     | Grey    | Grey, faded  |

`again`, `hard`, `good`, and `easy` without a prefix are the readable versions, for text and icons.

**Charts are ink.** The heatmap goes from paper to solid ink the more you review, the forecast is grey because it hasn't happened, and the bar under the pointer turns magenta.

All text meets WCAG AA on every surface it can sit on. Check again when a token changes.

## 2. Themes

Armin Light and Armin Dark are the defaults. Their tokens come from the stylesheets. Every other theme, built in or custom, is seven seed colors that `deriveThemeTokens` in `packages/core/src/themes.ts` turns into the full set. A new token needs a value in both Armin tables, in `deriveThemeTokens`, and in both stylesheets.

The account stores the choice, so web and mobile show the same theme. Both can switch the mode and the theme; custom themes are made on the web.

Flexoki was the default before the rebrand. Accounts that stored `flexoki-light` or `flexoki-dark` get Armin (`currentAppearance`); people who want Flexoki back can pick it from the list, where its ids are `flexoki-paper` and `flexoki-ink`.

## 3. Type

- **Page titles and big numbers:** Sofia Sans Extra Condensed, 800 to 900 (`page-title`, `font-display`). Sentence case, because a title can be a deck's name and people choose how to write that.
- **Rating buttons and "Show answer":** condensed, uppercase (`action-label`). They're the only uppercase buttons.
- **Everything else:** Sofia Sans. Headings inside a page are 700.
- **JetBrains Mono:** keys, code, and card source. Not counts, dates, or intervals.

The mobile app ships the same three families as variable fonts in `apps/mobile/assets/fonts/`.

Sofia Sans runs small, so `text-xs`, `text-sm`, `text-base`, and `text-lg` are one step larger than Tailwind's. Nothing goes below 0.75rem. In review, the question is 1.5rem and the answer 1.25rem.

**Links in running text** (`link`) are ink with a magenta underline.

## 4. Depth

Flat. Paper on ground, split by hairlines, with square corners. Menus, dialogs, and toasts float, so they get a solid 1px outline (`shadow-overlay`) instead of a soft shadow. Resting cards and controls get nothing.

## 5. Components

### Buttons

- **Primary:** ink, magenta on hover. One per screen.
- **Outline:** paper with a `border-strong` edge. **Ghost:** nothing until hover.
- **Focus:** 2px ring in ink, 2px away from the edge.

### Navigation

- A 16rem sidebar that collapses to a 3rem icon rail with the button beside the wordmark or `[`. A cookie keeps the state and the server renders it, so it never flashes on load.
- Order: Review, then Decks, Browse, and Stats, then "Your decks" with each due count. Only the deck list scrolls. The footer has Import from Anki, AI setup, and the theme switch, then the account row.
- The current page is a row in the ground color with ink text. Other rows are muted until hover.
- Review shows its count while cards are due and a check when you're done. In the rail, the count becomes a dot.
- Motion: width takes 240ms with ease-out-quart. Labels fade over 150ms, 75ms late when expanding and at once when collapsing.
- The account menu opens above its row, or beside the avatar in the rail. Right-click the theme row to pick Light, Dark, or System.
- Below 768px, a 48px top bar holds the menu button and the wordmark, and the sidebar slides in from the left.

On mobile, a tab bar replaces the sidebar: Review, Decks, Browse, and Stats on paper, with the current tab in ink. Settings opens from Stats.

### Decks

- Tiles of paper: name, description, how much is learned, then what's due, new, and learning. The learned bar is ink.

### Review

- One sheet of paper with the deck's name in the corner and the question in the middle. Nothing around it moves or uses color until the answer shows.
- After the answer, the four ratings are the brightest thing on the screen, each with its key and its next interval.
- For typed answers, the suggested rating gets an ink ring.

## 6. Do and don't

Do:

- Reach for ink first. Add color only when it carries one of the meanings above.
- Say in words what a color says.
- Look at every change in light, in dark, and in a derived theme such as Flexoki.

Don't:

- Add a second magenta thing to a screen.
- Bring cut paper, halftone, or marks from the brush into the app.
- Use a rating or state color for decoration.
- Put shadows on cards at rest.
