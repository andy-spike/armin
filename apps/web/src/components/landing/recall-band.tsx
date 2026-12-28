import { useState, type CSSProperties } from "react";
import { Band, GuideLink, Prompt } from "@/components/site/band";
import { DAY, span } from "@/components/site/time";
import { START, replay, review, type Rating } from "./memory";

const RATINGS: { rating: Rating; label: string; meaning: string }[] = [
  { rating: 1, label: "Again", meaning: "You didn't remember." },
  { rating: 2, label: "Hard", meaning: "You remembered, with real effort." },
  { rating: 3, label: "Good", meaning: "You remembered with normal effort." },
  { rating: 4, label: "Easy", meaning: "You knew it instantly." },
];
const LONGEST = 3000 * DAY;
const MOST = 9;

const labelOf = (rating: Rating) => RATINGS[rating - 1]!.label;

export function RecallBand() {
  const [ratings, setRatings] = useState<Rating[]>([]);
  const { memory, time } = replay(ratings);
  const elapsed = time - START;
  const waits = RATINGS.map(({ rating }) => review(memory, time, rating).due - time);
  const longest = Math.max(...waits);
  const full = elapsed > LONGEST || ratings.length >= MOST;
  const last = ratings.at(-1);
  return (
    <Band
      title="Your answer sets the date"
      why={
        <>
          <p>
            Try to recall, reveal the answer, then say <strong>how hard it was</strong>. That's the
            whole job.
          </p>
          <p>
            Armin works out the day your chance of remembering drops to <strong>90%</strong>, and
            shows you the card then.
          </p>
          <p>The scheduler is FSRS. You can aim higher or lower than 90%.</p>
        </>
      }
      guide={<GuideLink path="guides/reviewing/">Reviewing guide</GuideLink>}
    >
      <Prompt act="press the answer that fits.">
        {last ? "The same card, later on." : "A card you've never seen."}
      </Prompt>
      <div className="lp-today" role="status">
        <p>Day {Math.round(elapsed / DAY).toLocaleString("en-US")}</p>
        <p>
          {last ? (
            <>
              <strong>
                You said {labelOf(last)}, so it came back after {span(time - memory.lastReview!)}.
              </strong>{" "}
              {full ? "That's years of remembering it." : "How did it go this time?"}
            </>
          ) : (
            <>
              <strong>You just met this card.</strong> How well did you know it?
            </>
          )}
        </p>
      </div>
      <ul className="lp-answers">
        {RATINGS.map(({ rating, label, meaning }, index) => (
          <li key={rating}>
            <button
              type="button"
              className={`lp-tone-${label.toLowerCase()}`}
              disabled={full}
              onClick={() => setRatings([...ratings, rating])}
            >
              {label}
            </button>
            <div style={{ "--share": waits[index]! / longest } as CSSProperties}>
              <p>{meaning}</p>
              <span aria-hidden className={`lp-wait lp-tone-${label.toLowerCase()}`} />
              <strong>
                <span className="sr-only">Comes back in </span>
                {span(waits[index]!)}
              </strong>
            </div>
          </li>
        ))}
      </ul>
      <div className="lp-row">
        <p>
          {last ? `So far: ${ratings.map(labelOf).join(", ")}` : "Each bar is how long you'd wait."}
        </p>
        {last && (
          <button type="button" className="site-link" onClick={() => setRatings([])}>
            Start over
          </button>
        )}
      </div>
    </Band>
  );
}
