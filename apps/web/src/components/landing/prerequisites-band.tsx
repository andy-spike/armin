import { useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Band, GuideLink, Prompt } from "@/components/site/band";

type Name =
  | "tokens"
  | "vectors"
  | "softmax"
  | "context"
  | "embeddings"
  | "attention"
  | "cache"
  | "block";
type Point = [x: number, y: number];
type Card = { name: Name; label: string; needs: Name[]; width: number; wide: Point; tall: Point };

const CARDS: Card[] = [
  { name: "tokens", label: "Tokens", needs: [], width: 122, wide: [66, 60], tall: [80, 470] },
  { name: "vectors", label: "Vectors", needs: [], width: 122, wide: [66, 190], tall: [250, 470] },
  { name: "softmax", label: "Softmax", needs: [], width: 122, wide: [66, 320], tall: [312, 330] },
  {
    name: "context",
    label: "Context window",
    needs: ["tokens"],
    width: 150,
    wide: [328, 60],
    tall: [82, 190],
  },
  {
    name: "embeddings",
    label: "Embeddings",
    needs: ["tokens", "vectors"],
    width: 132,
    wide: [328, 190],
    tall: [165, 330],
  },
  {
    name: "attention",
    label: "Self-attention",
    needs: ["embeddings", "softmax"],
    width: 138,
    wide: [576, 256],
    tall: [280, 190],
  },
  {
    name: "cache",
    label: "KV cache",
    needs: ["attention", "context"],
    width: 128,
    wide: [806, 110],
    tall: [90, 50],
  },
  {
    name: "block",
    label: "Transformer block",
    needs: ["attention"],
    width: 164,
    wide: [798, 320],
    tall: [285, 50],
  },
];
const byName = Object.fromEntries(CARDS.map((card) => [card.name, card])) as Record<Name, Card>;
const LINKS = CARDS.flatMap((to) => to.needs.map((from) => ({ from: byName[from], to })));

const WIDE = { width: 882, height: 380 };
const TALL = { width: 380, height: 520 };

const spread = (from: number, to: Card, at: number) =>
  to.needs.length > 1 ? at + Math.sign(from - at) * 9 : at;

function wideLink(from: Card, to: Card) {
  const startX = from.wide[0] + from.width / 2 + 6;
  const endX = to.wide[0] - to.width / 2 - 14;
  const endY = spread(from.wide[1], to, to.wide[1]);
  const middle = (startX + endX) / 2;
  return {
    line: `M${startX} ${from.wide[1]}C${middle} ${from.wide[1]} ${middle} ${endY} ${endX} ${endY}`,
    tip: `M${endX} ${endY - 6}L${endX} ${endY + 6}L${endX + 10} ${endY}Z`,
  };
}

function tallLink(from: Card, to: Card) {
  const startY = from.tall[1] - 27;
  const endY = to.tall[1] + 36;
  const middle = (startY + endY) / 2;
  const endX = spread(from.tall[0], to, to.tall[0]);
  return {
    line: `M${from.tall[0]} ${startY}C${from.tall[0]} ${middle} ${endX} ${middle} ${endX} ${endY}`,
    tip: `M${endX - 6} ${endY}L${endX + 6} ${endY}L${endX} ${endY - 9}Z`,
  };
}

const listed = (names: Name[]) =>
  new Intl.ListFormat("en", { type: "conjunction" }).format(
    names.map((name) => byName[name].label),
  );

type Study = { learned: Name[]; opened: Name[]; asked: Name | null; status: ReactNode };

const FIRST: Study = {
  learned: ["tokens"],
  opened: ["tokens", "vectors", "softmax", "context"],
  asked: null,
  status: (
    <>
      Self-attention is locked. <span>It needs Embeddings and Softmax first.</span>
    </>
  ),
};

const missing = (card: Card, learned: Name[]) =>
  card.needs.filter((need) => !learned.includes(need));

function press(card: Card, { learned, opened }: Study): Study {
  const { name, label } = card;
  if (learned.includes(name)) {
    return {
      learned: learned.filter((other) => other !== name),
      opened,
      asked: null,
      status: (
        <>
          You forgot {label}. <span>It comes back for practice. What it opened stays open.</span>
        </>
      ),
    };
  }
  if (!opened.includes(name)) {
    return {
      learned,
      opened,
      asked: name,
      status: (
        <>
          {label} is locked. <span>Learn {listed(missing(card, learned))} first.</span>
        </>
      ),
    };
  }
  const now = [...learned, name];
  const fresh = CARDS.filter(
    (other) => !opened.includes(other.name) && missing(other, now).length === 0,
  ).map((other) => other.name);
  return {
    learned: now,
    opened: [...opened, ...fresh],
    asked: null,
    status: (
      <>
        You learned {label}.{" "}
        <span>{fresh.length ? `That opened ${listed(fresh)}.` : "Nothing new opened yet."}</span>
      </>
    ),
  };
}

export function PrerequisitesBand() {
  const [study, setStudy] = useState(FIRST);
  const { learned, opened, asked, status } = study;
  const stateOf = ({ name }: Card) =>
    learned.includes(name) ? "learned" : opened.includes(name) ? "ready" : "locked";
  const ready = CARDS.filter((card) => stateOf(card) === "ready").map(({ name }) => name);
  const locked = CARDS.filter((card) => stateOf(card) === "locked").map(({ name }) => name);

  const drawing = (
    { width, height }: { width: number; height: number },
    className: string,
    draw: typeof wideLink,
  ) => (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={className}
      aria-hidden
    >
      {LINKS.map(({ from, to }) => {
        const { line, tip } = draw(from, to);
        const known = learned.includes(from.name);
        const tone =
          asked === to.name && !known
            ? "needed"
            : known || opened.includes(to.name)
              ? "met"
              : undefined;
        return (
          <g key={`${from.name}-${to.name}`} data-tone={tone}>
            <path d={line} />
            <path d={tip} className="lp-tip" />
          </g>
        );
      })}
    </svg>
  );

  return (
    <Band
      title="Locked until you're ready"
      why={
        <>
          <p>
            Link a card to the ones it builds on. It stays <strong>out of your reviews</strong>{" "}
            until you've learned those.
          </p>
          <p>
            Forget a foundation later and it comes back for practice. What it opened{" "}
            <strong>stays open</strong>.
          </p>
        </>
      }
      guide={<GuideLink path="guides/prerequisites/">Prerequisites guide</GuideLink>}
    >
      <Prompt act="press a card to learn it, or to forget it.">
        A deck about language models.
      </Prompt>
      <p className="site-status" role="status">
        {status}
      </p>
      <div className="lp-graph-box">
        <div className="lp-graph">
          {drawing(WIDE, "lp-graph-wide", wideLink)}
          {drawing(TALL, "lp-graph-tall", tallLink)}
          {CARDS.map((card) => {
            const state = stateOf(card);
            return (
              <button
                key={card.name}
                type="button"
                className={cn("lp-node", `lp-node-${state}`)}
                style={
                  {
                    "--w": `${card.width}px`,
                    "--x": card.wide[0] / WIDE.width,
                    "--y": card.wide[1] / WIDE.height,
                    "--tall-x": card.tall[0] / TALL.width,
                    "--tall-y": card.tall[1] / TALL.height,
                  } as CSSProperties
                }
                onClick={() => setStudy(press(card, study))}
              >
                {card.label}
                <span className="sr-only">, </span>
                <small>
                  {state === "learned"
                    ? "learned"
                    : state === "ready"
                      ? "ready to study"
                      : `locked, needs ${missing(card, learned).length}`}
                </small>
              </button>
            );
          })}
        </div>
      </div>
      <dl className="lp-queue">
        <dt>New cards you'd get</dt>
        <dd>{ready.length ? listed(ready) : "None left. You learned the deck."}</dd>
        <dt>Kept out for now</dt>
        <dd>{locked.length ? listed(locked) : "Nothing."}</dd>
      </dl>
    </Band>
  );
}
