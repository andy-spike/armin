import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { anyApi as api } from "convex/server";
import { ensureDemoAccount, signInDemoAccount } from "./demo-account.mjs";
import { assertTarget, readState, root, saveState } from "./dev-environment.mjs";

const PRESETS = {
  default: "Four starter cards with one prerequisite link.",
  "locked-graph": "Three-tier prerequisite DAG showing locked dependents and mixed card types.",
  "due-burst": "Fifteen varied cards (basic, reversed, cloze, type-answer, KaTeX) for review QA.",
  "concept-low": "Concept card deck using CONCEPT_GENERATOR_FAKE for variant pool and curation QA.",
  empty: "An empty deck for verifying empty states.",
};

function parsePresetArg(argv) {
  const index = argv.indexOf("--preset");
  const value = index >= 0 ? argv[index + 1] : "default";
  if (!value) {
    throw new Error(`Missing preset name. Available: ${Object.keys(PRESETS).join(", ")}, list`);
  }
  return value;
}

async function seedDefaultPreset(client, state, createdUser) {
  if (state.seeded && !createdUser) {
    console.log("Test login verified; keeping all existing sample data.");
    return;
  }
  const { id: deckId } = await client.mutation(api.decks.create, {
    name: "Agent sample library",
    description: "Synthetic data for this worktree only.",
    requestId: `fixture:${state.id}:deck`,
  });
  const samples = [
    {
      type: "basic",
      content: {
        front: "What does a prerequisite link represent in Armin?",
        back: "Knowledge to learn before studying the dependent card.",
      },
    },
    {
      type: "basic",
      content: {
        front: "When does a card blocked by a prerequisite become eligible for study?",
        back: "When its active prerequisites are secured.",
      },
    },
    {
      type: "cloze",
      content: { text: "Armin schedules reviews using {{1::FSRS}}." },
    },
    {
      type: "type_answer",
      content: {
        prompt: "What abbreviation names Armin's review scheduler?",
        answer: "FSRS",
        acceptedAnswers: [],
      },
    },
  ];
  const cards = [];
  for (const [index, sample] of samples.entries()) {
    cards.push(
      await client.mutation(api.flashcards.create, {
        deckId,
        ...sample,
        tags: ["demo"],
        requestId: `fixture:${state.id}:card:${index}`,
      }),
    );
  }
  const graph = await client.query(api.graph.getDeck, { deckId });
  await client.mutation(api.graph.addPrereq, {
    prereqId: cards[0].id,
    dependentId: cards[1].id,
    expectedVersion: graph.version,
  });
  state.seeded = true;
  saveState(state);
  console.log("Created sample library with four cards and a prerequisite.");
}

async function seedLockedGraphPreset(client, state) {
  const { id: deckId } = await client.mutation(api.decks.create, {
    name: "QA: Locked graph",
    description: "Three-tier prerequisite graph for verifying locks and canvas layout.",
    requestId: `fixture:${state.id}:preset:locked-graph:deck`,
  });
  const specs = [
    {
      type: "basic",
      content: {
        front: "Foundation A: What is a directed acyclic graph?",
        back: "A directed graph with no cycles.",
      },
      tags: ["qa", "tier-1"],
    },
    {
      type: "basic_reversed",
      content: {
        front: "Foundation B: Topological order",
        back: "Linear ordering where every edge u -> v places u before v.",
      },
      tags: ["qa", "tier-1"],
    },
    {
      type: "cloze",
      content: {
        text: "Intermediate: A flashcard becomes {{1::secured}} once all its review units clear the stability floor.",
      },
      tags: ["qa", "tier-2"],
    },
    {
      type: "basic",
      content: {
        front: "Intermediate B: What happens when a prerequisite lapses after unlocking?",
        back: "Earned access stays intact; the dependent remains unlocked.",
      },
      tags: ["qa", "tier-2"],
    },
    {
      type: "type_answer",
      content: {
        prompt: "Advanced: Name the permanent unlock property in Armin.",
        answer: "earned access",
        acceptedAnswers: ["Earned access"],
      },
      tags: ["qa", "tier-3"],
    },
  ];
  const cards = [];
  for (const [index, spec] of specs.entries()) {
    cards.push(
      await client.mutation(api.flashcards.create, {
        deckId,
        ...spec,
        requestId: `fixture:${state.id}:preset:locked-graph:card:${index}`,
      }),
    );
  }
  const edges = [
    [0, 2],
    [1, 2],
    [1, 3],
    [2, 4],
    [3, 4],
  ];
  for (const [from, to] of edges) {
    const graph = await client.query(api.graph.getDeck, { deckId });
    const alreadyExists = graph.edges.some(
      (edge) => edge.prereqId === cards[from].id && edge.dependentId === cards[to].id,
    );
    if (!alreadyExists) {
      await client.mutation(api.graph.addPrereq, {
        prereqId: cards[from].id,
        dependentId: cards[to].id,
        expectedVersion: graph.version,
      });
    }
  }
  console.log("Seeded preset locked-graph (5 cards, 5 prerequisite edges).");
}

async function seedDueBurstPreset(client, state) {
  const { id: deckId } = await client.mutation(api.decks.create, {
    name: "QA: Due burst",
    description: "Fifteen mixed cards for reviewing keyboard shortcuts, math, and long text.",
    requestId: `fixture:${state.id}:preset:due-burst:deck`,
  });
  const items = [
    {
      type: "basic",
      content: { front: "Euler's identity", back: "$e^{i\\pi} + 1 = 0$" },
      tags: ["qa", "math"],
    },
    {
      type: "basic_reversed",
      content: { front: "HTTP 409", back: "Conflict (stale version or duplicate state)" },
      tags: ["qa", "http"],
    },
    {
      type: "cloze",
      content: {
        text: "FSRS tracks {{1::stability}}, {{2::difficulty}}, and {{3::retrievability}}.",
      },
      tags: ["qa", "fsrs"],
    },
    {
      type: "type_answer",
      content: { prompt: "Derivative of $\\sin(x)$", answer: "cos(x)", acceptedAnswers: ["cos x"] },
      tags: ["qa", "math"],
    },
    {
      type: "basic",
      content: {
        front:
          "Long-content layout check: Summarize why spaced repetition beats massed practice across multi-week intervals.",
        back: "Retrieving memories near the edge of forgetting strengthens storage stability far more efficiently than passive rereading in a single sitting, reducing total study time while preserving long-term recall.",
      },
      tags: ["qa", "long-text"],
    },
    ...Array.from({ length: 10 }, (_, index) => ({
      type: "basic",
      content: {
        front: `Burst card #${index + 1}: What is $2^{${index + 1}}$?`,
        back: `${2 ** (index + 1)}`,
      },
      tags: ["qa", "burst"],
    })),
  ];
  for (const [index, item] of items.entries()) {
    await client.mutation(api.flashcards.create, {
      deckId,
      ...item,
      requestId: `fixture:${state.id}:preset:due-burst:card:${index}`,
    });
  }
  console.log("Seeded preset due-burst (15 mixed cards).");
}

async function seedConceptLowPreset(client, state) {
  const { id: deckId } = await client.mutation(api.decks.create, {
    name: "QA: Concept pool",
    description: "Concept card seeded with the local fake variant generator.",
    requestId: `fixture:${state.id}:preset:concept-low:deck`,
  });
  await client.mutation(api.flashcards.create, {
    deckId,
    type: "concept",
    content: {
      brief:
        "Differentiate simple single-variable polynomials using the power rule. Vary exponents between 2 and 6 and coefficients between 1 and 9.",
      example: {
        exercise: "Find $\\frac{d}{dx}(3x^4 + 2x)$.",
        solution: "$12x^3 + 2$",
      },
    },
    tags: ["qa", "concept"],
    requestId: `fixture:${state.id}:preset:concept-low:card:0`,
  });
  console.log(
    "Seeded preset concept-low (1 concept card; requires Pro or self-hosted/fake generator).",
  );
}

async function seedEmptyPreset(client, state) {
  await client.mutation(api.decks.create, {
    name: "QA: Empty deck",
    description: "Empty deck for verifying empty-state layouts.",
    requestId: `fixture:${state.id}:preset:empty:deck`,
  });
  console.log("Seeded preset empty (1 empty deck).");
}

export async function seedWorktree(preset = "default") {
  if (preset === "list") {
    for (const [name, description] of Object.entries(PRESETS)) {
      console.log(`${name.padEnd(14)} ${description}`);
    }
    return;
  }
  if (!(preset in PRESETS)) {
    throw new Error(
      `Unknown preset "${preset}". Available: ${Object.keys(PRESETS).join(", ")}, list`,
    );
  }

  const state = readState();
  const values = assertTarget(state);
  const credentialsPath = join(root, ".armin/demo-account.json");
  const credentials = {
    email: "test@example.com",
    password: "armin1234",
  };
  writeFileSync(credentialsPath, `${JSON.stringify(credentials, null, 2)}\n`, {
    mode: 0o600,
  });

  const { created: createdUser } = await ensureDemoAccount({
    ...credentials,
    name: "Agent demo",
  });
  const { client, signOut } = await signInDemoAccount(values, state, credentials);
  try {
    await client.mutation(api.account.ensureLibrary, { timeZone: "UTC" });
    if (preset === "default") await seedDefaultPreset(client, state, createdUser);
    if (preset === "locked-graph") await seedLockedGraphPreset(client, state);
    if (preset === "due-burst") await seedDueBurstPreset(client, state);
    if (preset === "concept-low") await seedConceptLowPreset(client, state);
    if (preset === "empty") await seedEmptyPreset(client, state);
  } finally {
    await signOut();
  }
}

if (process.argv[1]?.endsWith("seed-worktree.mjs")) {
  const preset = parsePresetArg(process.argv.slice(2));
  seedWorktree(preset).catch((error) => {
    console.error(`Sample setup failed: ${error.message}`);
    process.exitCode = 1;
  });
}
