import { useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { MAX_FLASHCARDS_PER_DECK, PLAN_LIMITS, PLAN_PRICES } from "@armin/core/plans";
import { PRESET_VALUES } from "@armin/core/scheduling-presets";
import { Band, Prompt } from "@/components/site/band";
import { Headline, SitePage } from "@/components/site/site-page";
import { DAY, span } from "@/components/site/time";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useConceptsAvailable } from "@/lib/session";
import { formatStorage, picturesIn } from "@/lib/storage-size";

type Interval = "month" | "year";

const INTERVALS: { value: Interval; label: string }[] = [
  { value: "month", label: "Monthly" },
  { value: "year", label: "Yearly" },
];

const number = new Intl.NumberFormat("en-US");
const n = (value: number) => number.format(value);

const free = PLAN_LIMITS.free;
const pro = PLAN_LIMITS.pro;
const { monthlyUsd, yearlyUsd } = PLAN_PRICES.pro;
const yearlySavingPercent = Math.round((1 - yearlyUsd / (monthlyUsd * 12)) * 100);

function storage(bytes: number) {
  return `${formatStorage(bytes)}, about ${n(picturesIn(bytes))} pictures`;
}

const highlights = {
  free: [
    <>
      <strong>{n(free.flashcards)}</strong> cards in up to <strong>{free.decks}</strong> decks
    </>,
    <>
      <strong>{n(free.agentCardsPerMonth)}</strong> AI assistant cards a month
    </>,
    <>
      <strong>{formatStorage(free.mediaBytes)}</strong> for images and audio
    </>,
    <>Prerequisite graph and FSRS scheduling</>,
    <>Anki import and full export</>,
  ],
  pro: [
    <>
      <strong>{n(pro.flashcards)}</strong> cards in up to <strong>{n(pro.decks)}</strong> decks
    </>,
    <>
      <strong>{n(pro.agentCardsPerMonth)}</strong> AI assistant cards a month
    </>,
    <>
      <strong>{formatStorage(pro.mediaBytes)}</strong> for images and audio
    </>,
    <>Room for the largest Anki collections</>,
    <>Everything in Free</>,
  ],
} satisfies Record<"free" | "pro", ReactNode[]>;

type Cell = string | true;

type Comparison = {
  group: string;
  rows: { feature: string; hint?: string; free: Cell; pro: Cell }[];
}[];

const conceptRow = {
  feature: "Concept cards with generated practice exercises",
  free: "Not included",
  pro: `${n(pro.conceptVariantsPerMonth)} exercises a month`,
};

const comparison: Comparison = [
  {
    group: "Your library",
    rows: [
      {
        feature: "Cards",
        free: n(free.flashcards),
        pro: n(pro.flashcards),
      },
      {
        feature: "Review items",
        hint: "Each side of a reversed card and each cloze blank counts once.",
        free: n(free.reviewUnits),
        pro: n(pro.reviewUnits),
      },
      { feature: "Decks", free: n(free.decks), pro: n(pro.decks) },
      {
        feature: "Cards per deck",
        free: n(MAX_FLASHCARDS_PER_DECK),
        pro: n(MAX_FLASHCARDS_PER_DECK),
      },
      {
        feature: "Images and audio",
        hint: "One storage pool, shared by both.",
        free: storage(free.mediaBytes),
        pro: storage(pro.mediaBytes),
      },
    ],
  },
  {
    group: "AI assistants",
    rows: [
      {
        feature: "Connect ChatGPT, Claude, Gemini, Claude Code, Codex, and other MCP clients",
        free: true,
        pro: true,
      },
      {
        feature: "Cards created by assistants",
        free: `${n(free.agentCardsPerMonth)} a month`,
        pro: `${n(pro.agentCardsPerMonth)} a month`,
      },
      {
        feature: "Assistant changes",
        hint: "Creating, editing, moving, and linking cards and decks.",
        free: `${n(free.agentWritesPerHour)} an hour`,
        pro: `${n(pro.agentWritesPerHour)} an hour`,
      },
      {
        feature: "Anki import through an assistant",
        hint: "Doesn't count toward the monthly card allowance.",
        free: true,
        pro: true,
      },
    ],
  },
  {
    group: "Studying",
    rows: [
      { feature: "Prerequisite graph with locked cards", free: true, pro: true },
      { feature: "FSRS scheduling", free: true, pro: true },
      { feature: "Cram practice and stats", free: true, pro: true },
      { feature: "Equations, images, and audio on cards", free: true, pro: true },
      { feature: "Web and mobile", free: true, pro: true },
    ],
  },
  {
    group: "Your data",
    rows: [
      { feature: "Anki import (.apkg, .colpkg, text)", free: true, pro: true },
      { feature: "Full library export as a ZIP", free: true, pro: true },
    ],
  },
];

const questions = [
  {
    q: "What happens if Pro ends?",
    a: "Nothing is deleted. You keep studying and exporting everything; you just can't add cards past the free limits.",
  },
  {
    q: "Can I get a refund?",
    a: "Yes. Email support@armincards.app within 14 days of any payment for a full refund. You can cancel anytime from Settings → Billing; Pro then lasts until the end of the period you paid for.",
  },
  {
    q: "Who handles the payment?",
    a: "Polar, our merchant of record. Polar charges your card, handles sales tax and VAT, and sends your receipts. Armin never sees your card details.",
  },
  {
    q: "Why limit AI assistant cards?",
    a: "Assistants can create cards far faster than anyone can learn them. The monthly allowance keeps the service fast for everyone. Anki imports through an assistant don't count toward it.",
  },
  {
    q: "How big can a Pro library be?",
    a: `Pro fits libraries of up to ${n(pro.flashcards)} cards, more than the biggest medical school decks. Any single deck holds up to ${n(MAX_FLASHCARDS_PER_DECK)} cards on every plan, so very large Anki decks import as several decks. When the whole import doesn't fit, you can bring in the first cards that fit and upgrade later for the rest.`,
  },
];

const FEWEST = 10;
const PACE = PRESET_VALUES.balanced.newReviewUnitsPerDay;
const SCALE = Math.log(pro.flashcards / FEWEST);
const placeOf = (cards: number) => Math.log(cards / FEWEST) / SCALE;
const MARKS = [FEWEST, 100, free.flashcards, 10_000, pro.flashcards];

function cardsAt(place: number) {
  const cards = FEWEST * Math.exp(place * SCALE);
  const step = 10 ** Math.max(0, Math.floor(Math.log10(cards)) - 1);
  return Math.round(cards / step) * step;
}

function PlanFit() {
  const [place, setPlace] = useState(placeOf(400));
  const cards = cardsAt(place);
  const fits = cards <= free.flashcards;
  return (
    <Band
      title="Which one fits you?"
      why={
        <p>
          Count the cards you have, or the ones you plan to write. At the limit you can still{" "}
          <strong>study and export everything</strong>; you just can't add more.
        </p>
      }
    >
      <Prompt act="drag to your number.">How many cards?</Prompt>
      <div className="pr-count" role="status">
        <p>{n(cards)}</p>
        <p>
          <strong>{fits ? "Free is enough." : "That needs Pro."}</strong> At {PACE} new cards a day,
          that's {span((cards / PACE) * DAY)} of new material.
        </p>
      </div>
      <input
        type="range"
        className="pr-range"
        min={0}
        max={1}
        step={0.005}
        value={place}
        aria-label="Number of cards"
        aria-valuetext={`${n(cards)} cards`}
        style={{ "--place": place, "--free": placeOf(free.flashcards) } as CSSProperties}
        onChange={(event) => setPlace(Number(event.target.value))}
      />
      <ol className="pr-marks" aria-hidden>
        {MARKS.map((mark) => (
          <li key={mark} style={{ "--place": placeOf(mark) } as CSSProperties}>
            {n(mark)}
            {mark === free.flashcards && <strong>Free ends</strong>}
            {mark === pro.flashcards && <strong>Pro ends</strong>}
          </li>
        ))}
      </ol>
    </Band>
  );
}

function Highlights({ items }: { items: ReactNode[] }) {
  return (
    <ul>
      {items.map((item, index) => (
        <li key={index}>
          <Check aria-hidden />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function CellValue({ value }: { value: Cell }) {
  if (value !== true) return value;
  return (
    <>
      <Check aria-hidden />
      <span className="sr-only">Included</span>
    </>
  );
}

export function PricingPage() {
  const [interval, setInterval] = useState<Interval>("month");
  const yearly = interval === "year";
  const conceptsAvailable = useConceptsAvailable();
  const proHighlights = conceptsAvailable
    ? [
        ...highlights.pro.slice(0, 3),
        <>
          <strong>Concept cards</strong> with generated practice exercises
        </>,
        ...highlights.pro.slice(3),
      ]
    : highlights.pro;
  const sections: Comparison = conceptsAvailable
    ? comparison.map((section) =>
        section.group === "Studying"
          ? { ...section, rows: [...section.rows, conceptRow] }
          : section,
      )
    : comparison;

  return (
    <SitePage signIn>
      <div className="site-opening">
        <Headline promise={["Pay when", "you outgrow it."]}>Start free.</Headline>
        <p>
          {conceptsAvailable
            ? "Pro raises the limits and adds concept cards."
            : "Every feature is on both plans. Pro raises the limits."}
        </p>
      </div>

      <div className="pr-plans">
        <section aria-labelledby="plan-free" className="site-sheet">
          <h2 id="plan-free">Free</h2>
          <p className="pr-price">
            $0 <span>USD, forever</span>
          </p>
          <p>No card required.</p>
          <Link to="/sign-up" className="site-button site-button-quiet">
            Create a free account
          </Link>
          <Highlights items={highlights.free} />
        </section>

        <section aria-labelledby="plan-pro" className="site-sheet">
          <div className="pr-plan-top">
            <h2 id="plan-pro">Pro</h2>
            <div role="group" aria-label="Billing" className="pr-interval">
              {INTERVALS.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={interval === value}
                  onClick={() => setInterval(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <p className="pr-price">
            ${yearly ? yearlyUsd : monthlyUsd} <span>{yearly ? "USD a year" : "USD a month"}</span>
          </p>
          <p aria-live="polite">
            {yearly
              ? `Saves ${yearlySavingPercent}%. Cancel anytime.`
              : `Or $${yearlyUsd} a year. Cancel anytime.`}
          </p>
          <Link to="/settings" search={{ tab: "billing", interval }} className="site-button">
            Upgrade to Pro
          </Link>
          <Highlights items={proHighlights} />
        </section>
      </div>

      <PlanFit />

      {sections.map(({ group, rows }) => (
        <Band key={group} title={group}>
          <table className="site-table site-plans pr-compare">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Feature</span>
                </th>
                <th scope="col">Free</th>
                <th scope="col">Pro</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.feature}>
                  <th scope="row">
                    {row.feature}
                    {row.hint && <small>{row.hint}</small>}
                  </th>
                  <td>
                    <CellValue value={row.free} />
                  </td>
                  <td>
                    <CellValue value={row.pro} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Band>
      ))}

      <Band title="Questions">
        <Accordion multiple className="pr-questions">
          {questions.map(({ q, a }) => (
            <AccordionItem key={q} value={q}>
              <AccordionTrigger>{q}</AccordionTrigger>
              <AccordionContent>{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Band>
    </SitePage>
  );
}
