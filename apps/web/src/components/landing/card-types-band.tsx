import { createContext, use, useState, type ReactNode } from "react";
import { matchesTypeAnswer } from "@armin/core/flashcard-rules";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { Band, GuideLink, Prompt } from "@/components/site/band";
import { count } from "@/components/site/time";

const TYPED = { prompt: "Capital of Australia", answer: "Canberra", acceptedAnswers: [] };

const Revealed = createContext(false);

function Hidden({ children }: { children: ReactNode }) {
  const revealed = use(Revealed);
  return (
    <>
      <span className="lp-hidden" aria-hidden={!revealed}>
        {children}
      </span>
      {!revealed && <span className="sr-only">blank</span>}
    </>
  );
}

function Sides({ front, back }: { front: string; back: string }) {
  return (
    <>
      {front}
      <span className="lp-back">
        <Hidden>{back}</Hidden>
      </span>
    </>
  );
}

function Unit({ tag, children }: { tag: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <button type="button" className="lp-unit" aria-expanded={open} onClick={() => setOpen(!open)}>
      <small>{tag}</small>
      <Revealed value={open}>{children}</Revealed>
    </button>
  );
}

function TypedUnit() {
  const [text, setText] = useState("");
  return (
    <div className="lp-unit">
      <small>Unit 1</small>
      <label htmlFor="landing-typed">{TYPED.prompt}</label>
      <input
        id="landing-typed"
        value={text}
        autoComplete="off"
        spellCheck={false}
        placeholder="Type the answer"
        onChange={(event) => setText(event.target.value)}
      />
      <p role="status">
        {text.trim() === "" ? "" : matchesTypeAnswer(text, TYPED) ? "Correct." : "Not yet."}
      </p>
    </div>
  );
}

const LAYERS = [
  { x: 40, nodes: [40, 85, 130] },
  { x: 160, nodes: [22, 64, 106, 148] },
  { x: 280, nodes: [62, 108] },
];

function NetworkPicture() {
  return (
    <svg
      viewBox="0 0 320 200"
      className="lp-picture"
      role="img"
      aria-label="A small neural network with the names of two layers covered"
    >
      {LAYERS.slice(1).flatMap((layer, index) =>
        LAYERS[index]!.nodes.flatMap((from) =>
          layer.nodes.map((to) => (
            <path
              key={`${layer.x}-${from}-${to}`}
              d={`M${LAYERS[index]!.x} ${from}L${layer.x} ${to}`}
            />
          )),
        ),
      )}
      {LAYERS.flatMap(({ x, nodes }) =>
        nodes.map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="13" />),
      )}
      <text x="40" y="190">
        Input
      </text>
      <rect x="116" y="173" width="88" height="25" className="lp-mask-one" />
      <text x="160" y="191">
        1
      </text>
      <rect x="236" y="173" width="84" height="25" className="lp-mask-two" />
      <text x="278" y="191">
        2
      </text>
    </svg>
  );
}

const KINDS: {
  id: string;
  label: string;
  about: string;
  act: string;
  source: ReactNode;
  units: ReactNode;
  studied: string;
}[] = [
  {
    id: "cloze",
    label: "Cloze",
    about: "Hide words inside a sentence.",
    act: "press a review to fill it in.",
    source: (
      <>
        A model that <mark>{"{{1::overfits}}"}</mark> memorizes its{" "}
        <mark className="lp-second">{"{{2::training data}}"}</mark> instead of learning the{" "}
        <mark className="lp-second">{"{{2::pattern}}"}</mark>.{"\n\n"}
        <span>Same number, hidden together.</span>
      </>
    ),
    units: (
      <>
        <Unit tag="Unit 1">
          A model that <Hidden>overfits</Hidden> memorizes its training data instead of learning the
          pattern.
        </Unit>
        <Unit tag="Unit 2">
          A model that overfits memorizes its <Hidden>training data</Hidden> instead of learning the{" "}
          <Hidden>pattern</Hidden>.
        </Unit>
      </>
    ),
    studied: count(2, "review unit"),
  },
  {
    id: "basic",
    label: "Basic",
    about: "A front and a back.",
    act: "press the review to see the back.",
    source: (
      <>
        <span>front</span>
        {"\nWhat is an embedding?\n\n"}
        <span>back</span>
        {"\nA list of numbers that places a token near others with a similar meaning."}
      </>
    ),
    units: (
      <Unit tag="Unit 1">
        <Sides
          front="What is an embedding?"
          back="A list of numbers that places a token near others with a similar meaning."
        />
      </Unit>
    ),
    studied: count(1, "review unit"),
  },
  {
    id: "reversed",
    label: "Reversed",
    about: "One card, studied both ways.",
    act: "press each side.",
    source: (
      <>
        <span>front</span>
        {"\nla memoria\n\n"}
        <span>back</span>
        {"\nmemory"}
      </>
    ),
    units: (
      <>
        <Unit tag="Unit 1">
          <Sides front="la memoria" back="memory" />
        </Unit>
        <Unit tag="Unit 2">
          <Sides front="memory" back="la memoria" />
        </Unit>
      </>
    ),
    studied: count(2, "review unit"),
  },
  {
    id: "typed",
    label: "Typed",
    about: "You type it, Armin checks it.",
    act: "try it. capitals don't matter.",
    source: (
      <>
        <span>prompt</span>
        {`\n${TYPED.prompt}\n\n`}
        <span>answer</span>
        {`\n${TYPED.answer}`}
      </>
    ),
    units: <TypedUnit />,
    studied: count(1, "review unit"),
  },
  {
    id: "image",
    label: "Image",
    about: "Cover parts of a picture. These come in from Anki.",
    act: "press a review to uncover it.",
    source: <NetworkPicture />,
    units: (
      <>
        <Unit tag="Unit 1, the box marked 1">
          <Hidden>Hidden layer</Hidden>
        </Unit>
        <Unit tag="Unit 2, the box marked 2">
          <Hidden>Output layer</Hidden>
        </Unit>
      </>
    ),
    studied: count(2, "review unit"),
  },
  {
    id: "concept",
    label: "Concept",
    about: "Practice a skill, with a new exercise each time. Needs Pro.",
    act: "press for the answer.",
    source: (
      <>
        <span>concept</span>
        {"\nPercent change\n\n"}
        <span>worked example</span>
        {"\n80 to 100 is 20 / 80, so +25%"}
      </>
    ),
    units: (
      <>
        <Unit tag="First review">
          <Sides front="50 to 65" back="+30%" />
        </Unit>
        <Unit tag="The review after that">
          <Sides front="200 to 150" back="-25%" />
        </Unit>
      </>
    ),
    studied: "1 review unit, new exercise each time",
  },
];

export function CardTypesBand() {
  return (
    <Band
      title="Six kinds of card"
      why={
        <>
          <p>
            You write a <strong>card</strong>. You study its <strong>review units</strong>, and each
            one has its own schedule.
          </p>
          <p>So you can know a word in one direction and still practice the other.</p>
        </>
      }
      guide={<GuideLink path="guides/cards-and-decks/">Cards and decks guide</GuideLink>}
    >
      <Tabs defaultValue="cloze" className="site-tabs">
        <TabsList aria-label="Kinds of card">
          {KINDS.map(({ id, label }) => (
            <TabsTab key={id} value={id}>
              {label}
            </TabsTab>
          ))}
        </TabsList>
        {KINDS.map(({ id, about, act, source, units, studied }) => (
          <TabsPanel key={id} value={id}>
            <Prompt act={act}>{about}</Prompt>
            <div className="lp-two">
              <div>
                <h3>You write</h3>
                <div className="lp-source">{source}</div>
              </div>
              <div>
                <h3>You study: {studied}</h3>
                {units}
              </div>
            </div>
          </TabsPanel>
        ))}
      </Tabs>
    </Band>
  );
}
