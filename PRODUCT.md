# Product

## Register

product

## Users

Self-directed learners studying technical or layered subjects (programming,
languages, sciences) on web and mobile. They're often at a computer, in a
focused session, building real expertise over weeks and months rather than
cramming. Many are technically literate — comfortable with keyboard shortcuts,
tools for organizing knowledge and writing effective study prompts.

The job to be done: build durable, _hierarchical_ knowledge. Create decks and
cards, wire up prerequisite relationships, and run short spaced-repetition review
sessions that adapt to actual recall. The recurring primary task on most screens
is reviewing due cards quickly and judging recall honestly; the secondary task is
authoring and structuring cards into a prerequisite graph.

## Product Purpose

Armin is an FSRS-scheduled flashcard app for web and mobile that treats
knowledge as a graph instead of a flat pile. Cards declare prerequisites, and a
card stays locked until its foundations are learned — so new material always lands
on knowledge already secured, and a visual canvas makes the dependency tree
editable.

It exists because most flashcard apps treat every card as an independent island,
ignoring that real learning is layered. It's an open-source, MIT-licensed personal
project with account-owned libraries stored in Convex. Success looks
like: a learner sits down, the right cards are due, review is fast and almost
entirely keyboard-driven, and over time they can see and trust the structure of
what they know.

## Brand Personality

A sharp friend who studies too. Three words: **honest, clear, on your side**.
Armin explains things the way a good teacher would: a few plain words, a real
example, and something to try. When there's a joke, it's dry and short, and
never on the learner. Forgetting is normal here, and the product treats it that
way.

The volume depends on where you are. The landing page and anything that
introduces Armin use poster inks and heavy type to explain how it works. The
study screens are quiet, because someone is trying to think.

## Anti-references

- **Generic SaaS dashboard.** No cards-everywhere grids, blue gradients, hero
  metrics, or the default AI-app look.
- **Cluttered like Anki.** No dense option panels, dated chrome, or overwhelming
  configuration surfaced up front. Power lives behind a calm surface.
- **Paper-and-ink study apps.** No cream backgrounds, literary serifs, or
  notebook textures in the brand. That look belongs to everyone else.
- **Fake street.** No graffiti fonts, drips, or spray-can clip art.
- **Gamified.** No confetti storms, streak guilt, or badges.
- **Show over substance.** No long animated intros or scroll tricks. If it doesn't
  explain Armin, it goes.

## Design Principles

1. **Content is the interface.** The card being learned is the most important
   thing on screen; chrome recedes so the material can be read and recalled.
2. **Quiet where people study, power on demand.** In the app, surface the calm path first; depth
   (prerequisite editing, scheduling internals, AI authoring) is reachable but
   never forced into view.
3. **Keyboard-first, friction-last.** Review and authoring should be fully
   operable from the keyboard; every common action has an obvious shortcut and a
   fast path.
4. **Show the structure.** Make hierarchy and prerequisite relationships
   legible and trustworthy — locked/unlocked, due/learned, what-builds-on-what
   should be visible and honest, not hidden behind a black box.
5. **Honest, never harsh.** Say what happened in plain words. Celebrate momentum;
   never guilt-trip a missed day or a forgotten card.

## Accessibility & Inclusion

Target **WCAG 2.1 AA**: body text ≥4.5:1 contrast, large text ≥3:1, including
placeholder and muted text. Full keyboard navigation is a hard requirement given
the keyboard-first review loop, with visible focus states throughout. Honor
`prefers-reduced-motion` on every animation (crossfade or instant alternative).
Don't encode meaning in color alone — pair due/new/locked states with text or
icon cues so they survive color-blindness.
