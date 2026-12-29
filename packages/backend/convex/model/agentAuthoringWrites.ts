import { generateReviewUnits } from "@armin/core/flashcard-types";
import { Rating } from "@armin/core/scheduler";
import { formatInterval } from "@armin/core/study";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { requireDeck } from "./agentAuth";
import { parseAgentInput } from "./agentInput";
import { cardPreview, deckLink, deckUrl } from "./agentResults";
import { agentToolSchemas } from "./agentTools";
import { countAgentCards } from "./agentWrites";
import { insertDeck, updateDeckDetails } from "./decks";
import { fail } from "./errors";
import {
  editFlashcard,
  insertFlashcard,
  moveFlashcard,
  setFlashcardArchived,
  validateFlashcardInput,
  type ValidatedFlashcard,
} from "./flashcards";
import { graphRevision, linkPrerequisites, unlinkPrerequisite } from "./prereqs";
import { dueCounts } from "./queue";
import { rateReviewUnit } from "./review";
import { parseFlashcard, type TagCache } from "./study";
import { checkCapacity } from "./usage";

export const MAX_TEXT_LINES = 40;

const RATINGS = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
} as const;

export function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

export function cardView(card: Doc<"flashcards">, deckName: string) {
  const { type, content } = parseFlashcard(card);
  return {
    id: card._id,
    deckId: card.deckId,
    deckName,
    type,
    preview: cardPreview(type, content),
    tags: card.tags,
    archived: card.archived,
    version: card.version,
    url: deckUrl(card.deckId),
  };
}

export async function cardForAccess(
  ctx: QueryCtx,
  connection: Doc<"agentConnections">,
  id: string,
) {
  const cardId = ctx.db.normalizeId("flashcards", id);
  const card = cardId ? await ctx.db.get(cardId) : null;
  if (!card || card.libraryId !== connection.libraryId) fail("NOT_FOUND", "Card not found.");
  await requireDeck(ctx, connection, card.deckId);
  return card;
}

async function cardForEdit(
  ctx: QueryCtx,
  connection: Doc<"agentConnections">,
  id: string,
  expectedVersion: number,
) {
  const card = await cardForAccess(ctx, connection, id);
  if (card.version !== expectedVersion)
    fail(
      "CONFLICT",
      "This card changed elsewhere. Read it again and ask before replacing the newer edit.",
    );
  return card;
}

function textInput(type: string, content: unknown) {
  const input = validateFlashcardInput(type, content);
  if (type === "image_occlusion" || input.mediaFiles.length)
    fail("INVALID", "Agent authoring currently supports text cards only. Use Armin for images.");
  return input;
}

async function saveCards(ctx: MutationCtx, connection: Doc<"agentConnections">, input: unknown) {
  const args = parseAgentInput(agentToolSchemas.save_cards, input);
  const now = Date.now();
  await checkCapacity(ctx, connection.libraryId, {
    decks: args.deck.mode === "new" ? 1 : 0,
    flashcards: args.cards.length,
  });
  await countAgentCards(ctx, connection.libraryId, args.cards.length);
  let deck: Doc<"decks">;
  if (args.deck.mode === "new") {
    const deckId = await insertDeck(ctx, {
      libraryId: connection.libraryId,
      name: args.deck.name,
      description: args.deck.description,
      now,
    });
    await ctx.db.insert("agentCreatedDecks", {
      libraryId: connection.libraryId,
      connectionId: connection._id,
      deckId,
    });
    deck = (await ctx.db.get(deckId))!;
  } else {
    const id = ctx.db.normalizeId("decks", args.deck.deckId);
    if (!id) fail("NOT_FOUND", "Deck not found.");
    deck = await requireDeck(ctx, connection, id);
  }
  const ids = new Map<string, Id<"flashcards">>();
  const tagCache: TagCache = new Map();
  for (const item of args.cards) {
    if (ids.has(item.key)) fail("INVALID", "Each card key must be unique within the batch.");
    const parsed = textInput(item.card.type, item.card.content);
    const id = await insertFlashcard(ctx, {
      libraryId: connection.libraryId,
      deckId: deck._id,
      input: parsed,
      tags: item.tags ?? [],
      now,
      agentConnectionId: connection._id,
      tagCache,
    });
    ids.set(item.key, id);
  }
  const links = (args.prerequisites ?? []).map((edge) => {
    const prereqId = ids.get(edge.prerequisiteKey);
    const dependentId = ids.get(edge.dependentKey);
    if (!prereqId || !dependentId)
      fail("INVALID", "Prerequisites must refer to card keys in this batch.");
    return { prereqId, dependentId };
  });
  const added = await linkPrerequisites(ctx, deck, links, now);
  const url = deckUrl(deck._id);
  const summary = `Created ${ids.size} ${ids.size === 1 ? "card" : "cards"} and ${added.length} ${added.length === 1 ? "prerequisite" : "prerequisites"}`;
  const idLines = [...ids].map(([key, id]) => `- ${key} -> ${id}`);
  const shown = idLines.slice(0, MAX_TEXT_LINES);
  if (idLines.length > shown.length)
    shown.push(`… and ${idLines.length - shown.length} more; read_deck lists every card ID.`);
  return {
    deckId: deck._id,
    summary,
    value: {
      deckId: deck._id,
      cards: [...ids].map(([key, id]) => ({ key, id })),
      prerequisiteCount: added.length,
      url,
      summary,
    },
    text: [`${summary} in "${deck.name}" (deck ${deck._id}).`, ...shown, `Study: ${url}`].join(
      "\n",
    ),
    links: [deckLink(deck)],
  };
}

async function editCard(ctx: MutationCtx, connection: Doc<"agentConnections">, input: unknown) {
  const args = parseAgentInput(agentToolSchemas.update_card, input);
  const card = await cardForEdit(ctx, connection, args.cardId, args.expectedVersion);
  if (card.type === "concept")
    fail("INVALID", "Concept cards can only be created and edited in Armin's card editor.");
  let parsed: ValidatedFlashcard | undefined;
  if (args.card) {
    parsed = textInput(args.card.type, args.card.content);
    const newKeys = new Set(generateReviewUnits(parsed.type, parsed.content).map((u) => u.subKey));
    const units = await ctx.db
      .query("reviewUnits")
      .withIndex("by_flashcard", (q) => q.eq("flashcardId", card._id))
      .collect();
    if (units.some((u) => !newKeys.has(u.subKey)))
      fail(
        "INVALID",
        "This edit would remove review items and their history. Make this structural change in Armin's editor.",
      );
    const media = await ctx.db
      .query("flashcardMedia")
      .withIndex("by_flashcard", (q) => q.eq("flashcardId", card._id))
      .first();
    if (media) fail("INVALID", "Edit cards containing images in Armin.");
  }
  await editFlashcard(ctx, card, { input: parsed, tags: args.tags }, Date.now());
  const updated = (await ctx.db.get(card._id))!;
  const deck = (await ctx.db.get(updated.deckId))!;
  const view = cardView(updated, deck.name);
  const summary = "Updated a card";
  return {
    deckId: updated.deckId,
    summary,
    value: { ...view, summary },
    text: `Updated card ${view.id} (v${view.version}) in "${deck.name}": ${view.preview}`,
    links: [deckLink(deck)],
  };
}

async function archiveCard(ctx: MutationCtx, connection: Doc<"agentConnections">, input: unknown) {
  const args = parseAgentInput(agentToolSchemas.set_card_archived, input);
  const card = await cardForEdit(ctx, connection, args.cardId, args.expectedVersion);
  await setFlashcardArchived(ctx, card, args.archived, Date.now());
  const updated = (await ctx.db.get(card._id))!;
  const deck = (await ctx.db.get(updated.deckId))!;
  const view = cardView(updated, deck.name);
  const summary = args.archived ? "Archived a card" : "Unarchived a card";
  return {
    deckId: updated.deckId,
    summary,
    value: { ...view, summary },
    text: `${args.archived ? "Archived" : "Unarchived"} card ${view.id} (v${view.version}) in "${deck.name}": ${view.preview}${args.archived ? ". It is hidden from study; set archived false to restore it." : ""}`,
    links: [deckLink(deck)],
  };
}

async function editDeck(ctx: MutationCtx, connection: Doc<"agentConnections">, input: unknown) {
  const args = parseAgentInput(agentToolSchemas.update_deck, input);
  const id = ctx.db.normalizeId("decks", args.deckId);
  if (!id) fail("NOT_FOUND", "Deck not found.");
  const deck = await requireDeck(ctx, connection, id);
  if (deck.version !== args.expectedVersion)
    fail("CONFLICT", "This deck changed elsewhere. Read it again before editing.");
  const version = await updateDeckDetails(ctx, deck, args, Date.now());
  const updated = (await ctx.db.get(id))!;
  const library = await ctx.db.get(connection.libraryId);
  if (!library) fail("UNAUTHENTICATED", "This library is unavailable.");
  const counters = await ctx.db
    .query("deckCounters")
    .withIndex("by_deck", (q) => q.eq("deckId", id))
    .unique();
  const dueCount = (await dueCounts(ctx, library, Date.now())).perDeck[id] ?? 0;
  const summary = "Updated deck details";
  return {
    deckId: id,
    summary,
    value: {
      id,
      deckId: id,
      name: updated.name,
      description: updated.description,
      version,
      cardCount: counters?.active ?? 0,
      dueCount,
      url: deckUrl(id),
      summary,
    },
    text: `Updated deck "${updated.name}" (id ${id}, v${version}): ${plural(counters?.active ?? 0, "card", "cards")}, ${dueCount} due.`,
    links: [deckLink(updated)],
  };
}

async function setPrerequisite(
  ctx: MutationCtx,
  connection: Doc<"agentConnections">,
  input: unknown,
) {
  const args = parseAgentInput(agentToolSchemas.set_prerequisite, input);
  const deckId = ctx.db.normalizeId("decks", args.deckId);
  if (!deckId) fail("NOT_FOUND", "Deck not found.");
  const deck = await requireDeck(ctx, connection, deckId);
  if (graphRevision(deck) !== args.expectedRevision)
    fail("CONFLICT", "The deck's graph changed. Read it again before changing prerequisites.");
  const prereq = await cardForAccess(ctx, connection, args.prerequisiteId);
  const dependent = await cardForAccess(ctx, connection, args.dependentId);
  if (prereq.deckId !== deckId || dependent.deckId !== deckId)
    fail("INVALID", "Prerequisites must stay in the same authorized deck.");
  const now = Date.now();
  let changed = false;
  if (args.present) {
    changed =
      (
        await linkPrerequisites(
          ctx,
          deck,
          [{ prereqId: prereq._id, dependentId: dependent._id }],
          now,
        )
      ).length > 0;
  } else {
    const edge = await ctx.db
      .query("prereqs")
      .withIndex("by_pair", (q) => q.eq("prereqId", prereq._id).eq("dependentId", dependent._id))
      .unique();
    if (edge) {
      await unlinkPrerequisite(ctx, edge, now);
      changed = true;
    }
  }
  const revision = args.expectedRevision + (changed ? 1 : 0);
  const summary = args.present ? "Added a prerequisite" : "Removed a prerequisite";
  return {
    deckId,
    summary,
    value: { deckId, revision, url: deckUrl(deckId), summary },
    text: `${summary}: ${prereq._id} -> ${dependent._id} in deck "${deck.name}" (revision ${revision}).`,
    links: [deckLink(deck)],
  };
}

async function moveCard(ctx: MutationCtx, connection: Doc<"agentConnections">, input: unknown) {
  const args = parseAgentInput(agentToolSchemas.move_card, input);
  const card = await cardForEdit(ctx, connection, args.cardId, args.expectedVersion);
  const target = ctx.db.normalizeId("decks", args.targetDeckId);
  if (!target) fail("NOT_FOUND", "Deck not found.");
  const deck = await requireDeck(ctx, connection, target);
  const incoming = await ctx.db
    .query("prereqs")
    .withIndex("by_dependent", (q) => q.eq("dependentId", card._id))
    .first();
  const outgoing = await ctx.db
    .query("prereqs")
    .withIndex("by_prereq", (q) => q.eq("prereqId", card._id))
    .first();
  if (incoming || outgoing)
    fail(
      "INVALID",
      "This card has prerequisites or dependents. Moving would remove those links; discuss and explicitly remove them first.",
    );
  await moveFlashcard(ctx, card, target, Date.now());
  const updated = (await ctx.db.get(card._id))!;
  const view = cardView(updated, deck.name);
  const summary = "Moved a card";
  return {
    deckId: target,
    summary,
    value: { ...view, summary },
    text: `Moved card ${view.id} (v${view.version}) to "${deck.name}": ${view.preview}`,
    links: [deckLink(deck)],
  };
}

async function rateCard(ctx: MutationCtx, connection: Doc<"agentConnections">, input: unknown) {
  const args = parseAgentInput(agentToolSchemas.rate_card, input);
  const unitId = ctx.db.normalizeId("reviewUnits", args.unitId);
  if (!unitId) fail("NOT_FOUND", "Review unit not found.");
  const expectedVersion = Number(args.expectedState);
  if (!Number.isInteger(expectedVersion) || expectedVersion <= 0)
    fail("INVALID", "stateToken is not valid. Call get_due_cards again.");
  const library = await ctx.db.get(connection.libraryId);
  if (!library || library.status !== "active")
    fail("UNAUTHENTICATED", "This library is unavailable.");
  const result = await rateReviewUnit(ctx, library, {
    reviewUnitId: unitId,
    rating: RATINGS[args.rating],
    expectedVersion,
  });
  if (result.status !== "ok") fail("CONFLICT", result.message);
  const unit = await ctx.db.get(result.reviewUnitId);
  if (!unit) fail("NOT_FOUND", "Review unit not found.");
  const now = Date.now();
  const summary = `Rated a card ${args.rating}`;
  const deck = await ctx.db.get(result.deckId);
  return {
    deckId: result.deckId,
    summary,
    value: {
      unitId: unit._id,
      cardId: unit.flashcardId,
      deckId: unit.deckId,
      rating: args.rating,
      version: unit.version,
      due: unit.due,
      url: deckUrl(unit.deckId),
      summary,
    },
    text: `Rated card ${unit.flashcardId} "${args.rating}"; next due in ${formatInterval(now, unit.due)}.`,
    ...(deck ? { links: [deckLink(deck)] } : {}),
  };
}

export const authoringWriteOperations = {
  save_cards: saveCards,
  update_card: editCard,
  set_card_archived: archiveCard,
  update_deck: editDeck,
  set_prerequisite: setPrerequisite,
  move_card: moveCard,
  rate_card: rateCard,
};
