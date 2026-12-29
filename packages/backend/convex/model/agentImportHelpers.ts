import { generateReviewUnits } from "@armin/core/flashcard-types";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { agentAccess, hashSecret } from "./agentAuth";
import { fail } from "./errors";
import { insertFlashcard, validateFlashcardInput } from "./flashcards";
import { bumpRevision } from "./study";
import { libraryLimits, libraryUsage } from "./usage";

export const STAGING_TTL_MS = 24 * 3_600_000;
export const RETENTION_MS = 30 * 24 * 3_600_000;
export const MAX_BATCH_CARDS = 100;
export const MAX_BATCH_UNITS = 1_500;
export const MATERIALIZE_CARDS = 20;
export const CLEANUP_BATCH = 200;

export type ActiveStatus = "staging" | "materializing";

export function isActive(status: Doc<"agentImports">["status"]): status is ActiveStatus {
  return status === "staging" || status === "materializing";
}

export function expired(row: Doc<"agentImports">) {
  return row.expiresAt <= Date.now() || !isActive(row.status);
}

async function activeImportConnection(
  ctx: QueryCtx,
  connection: Doc<"agentConnections">,
  library: Doc<"libraries">,
) {
  if (!connection.componentConnectionId) return false;
  try {
    const access = await agentAccess(
      ctx,
      {
        userId: library.ownerId,
        connectionId: connection.componentConnectionId,
        scopes: ["armin:import"],
      },
      "armin:import",
    );
    return access.connection._id === connection._id;
  } catch {
    return false;
  }
}

export async function ownedImport(
  ctx: Pick<QueryCtx, "db">,
  connection: Doc<"agentConnections">,
  importId: string,
) {
  const id = ctx.db.normalizeId("agentImports", importId);
  const row = id ? await ctx.db.get(id) : null;
  if (!row || row.connectionId !== connection._id || row.libraryId !== connection.libraryId)
    fail("NOT_FOUND", "Anki import not found for this connection.");
  return row;
}

async function mediaCount(ctx: Pick<QueryCtx, "db">, importId: Id<"agentImports">) {
  return (
    await ctx.db
      .query("agentImportMedia")
      .withIndex("by_import", (q) => q.eq("importId", importId))
      .take(5_001)
  ).length;
}

export async function summary(
  ctx: Pick<QueryCtx, "db">,
  row: Doc<"agentImports">,
  includeResult = false,
) {
  const staged = new Set(row.stagedKeys);
  const skipped = new Set(row.skipped.map((item) => item.key));
  const unresolved = row.unresolved.map((item) => ({
    ...item,
    disposition: staged.has(item.key)
      ? ("staged" as const)
      : skipped.has(item.key)
        ? ("skipped" as const)
        : ("missing" as const),
  }));
  const missing = [
    ...row.planKeys.filter((key) => !staged.has(key) && !skipped.has(key)),
    ...unresolved.filter((item) => item.disposition === "missing").map((item) => item.key),
  ];
  const declared = new Map(row.decks.map((deck) => [deck.key, deck]));
  const decks = row.usedDeckKeys
    .map((key) => declared.get(key))
    .filter((deck): deck is NonNullable<typeof deck> => Boolean(deck))
    .map(({ key, name, ankiName, cardCount }) => ({ key, name, ankiName, cardCount }));
  return {
    importId: row._id,
    status: row.status,
    fileName: row.fileName,
    sourceSha256: row.sourceSha256,
    kitVersion: row.kitVersion,
    contentDigest: row.contentDigest ?? null,
    decks,
    totals: row.totals,
    counts: {
      flashcards: row.counts.flashcards,
      reviewUnits: row.counts.reviewUnits,
      skipped: row.counts.skipped,
      mediaFiles: await mediaCount(ctx, row._id),
    },
    polished: row.polished,
    repaired: row.repaired,
    changes: row.changes ?? [],
    warnings: row.warnings,
    skipped: row.skipped,
    unresolved,
    missing,
    ready: missing.length === 0 && row.counts.flashcards > 0,
    expiresAt: row.expiresAt,
    error: row.error ?? null,
    ...(includeResult && row.result
      ? {
          result: {
            ...row.result,
            decks: row.result.decks.map((deck) => ({
              ...deck,
              url: `${(process.env.SITE_URL ?? "").replace(/\/$/, "")}/deck/${encodeURIComponent(deck.deckId)}`,
            })),
          },
        }
      : {}),
  };
}

export async function previewChecksum(ctx: Pick<QueryCtx, "db">, row: Doc<"agentImports">) {
  const value = await summary(ctx, row);
  return { summary: value, checksum: await hashSecret(JSON.stringify(value)) };
}

export function uploadTokenValid(row: Doc<"agentImports">, tokenHash: string) {
  const now = Date.now();
  return (
    row.uploadTokenHash === tokenHash &&
    (row.uploadTokenExpiresAt ?? 0) > now &&
    row.status === "staging" &&
    row.expiresAt > now
  );
}

export async function importStillAuthorized(ctx: QueryCtx, row: Doc<"agentImports">) {
  const library = await ctx.db.get(row.libraryId);
  const connection = await ctx.db.get(row.connectionId);
  return Boolean(
    library &&
    library.status === "active" &&
    connection &&
    !connection.revokedAt &&
    connection.libraryId === row.libraryId &&
    (await activeImportConnection(ctx, connection, library)),
  );
}

export async function assertStillAuthorized(ctx: MutationCtx, row: Doc<"agentImports">) {
  if (!(await importStillAuthorized(ctx, row)))
    throw new Error("The import authorization is no longer active.");
}

export async function publishStagingDecks(ctx: MutationCtx, row: Doc<"agentImports">) {
  const importId = row._id;
  if (row.materialized !== row.counts.flashcards)
    throw new Error(
      `Only ${row.materialized} of ${row.counts.flashcards} staged cards were materialized.`,
    );
  const now = Date.now();
  const decks = [];
  for (const { key, deckId } of row.materializedDecks) {
    const deck = await ctx.db.get(deckId);
    if (!deck || deck.libraryId !== row.libraryId) continue;
    await ctx.db.patch(deckId, { staging: false, updatedAt: now });
    const owned = await ctx.db
      .query("agentCreatedDecks")
      .withIndex("by_connection_deck", (q) =>
        q.eq("connectionId", row.connectionId).eq("deckId", deckId),
      )
      .unique();
    if (!owned)
      await ctx.db.insert("agentCreatedDecks", {
        libraryId: row.libraryId,
        connectionId: row.connectionId,
        deckId,
      });
    decks.push({ key, name: deck.name, deckId });
  }
  if (decks.length === 0) throw new Error("No staging decks survived materialization.");
  await ctx.db.patch(row._id, {
    status: "finalized",
    result: {
      decks,
      flashcards: row.counts.flashcards,
      reviewUnits: row.counts.reviewUnits,
      skipped: row.counts.skipped,
      polished: row.polished,
      repaired: row.repaired,
    },
    updatedAt: now,
    expiresAt: now + RETENTION_MS,
  });
  await ctx.db.insert("agentActivity", {
    libraryId: row.libraryId,
    connectionId: row.connectionId,
    clientName: (await ctx.db.get(row.connectionId))?.name ?? "AI assistant",
    summary: `Imported ${row.counts.flashcards} cards from Anki into ${decks.length} ${decks.length === 1 ? "deck" : "decks"}`,
    deckId: decks[0]!.deckId,
    createdAt: now,
  });
  await ctx.scheduler.runAfter(0, internal.agentImports.cleanupImport, { importId });
  await bumpRevision(ctx, row.libraryId);
}

export async function writeCardBatch(
  ctx: MutationCtx,
  row: Doc<"agentImports">,
  cards: Doc<"agentImportCards">[],
) {
  const importId = row._id;
  const deckMap = new Map(row.materializedDecks.map((deck) => [deck.key, deck.deckId]));
  let batchUnits = 0;
  let estimatedBytes = 0;
  const prepared = [];
  for (const card of cards) {
    const deckId = deckMap.get(card.deckKey);
    if (!deckId) throw new Error("A staged card names a deck that is not materializing.");
    const input = validateFlashcardInput(card.type, JSON.parse(card.content) as unknown);
    const units = generateReviewUnits(input.type, input.content).length;
    const bytes = new TextEncoder().encode(input.serialized).byteLength * (units + 3);
    if (
      prepared.length > 0 &&
      (estimatedBytes + bytes > 4 * 1024 * 1024 || batchUnits + units > MAX_BATCH_UNITS)
    )
      break;
    estimatedBytes += bytes;
    batchUnits += units;
    prepared.push({ card, deckId, input });
  }
  const usage = await libraryUsage(ctx, row.libraryId);
  const limits = await libraryLimits(ctx, row.libraryId);
  if (usage.flashcards + prepared.length > limits.flashcards)
    throw new Error("The library reached its flashcard limit while this import materialized.");
  if (usage.reviewUnits + batchUnits > limits.reviewUnits)
    throw new Error("The library reached its review-item limit while this import materialized.");
  for (const { input } of prepared) {
    for (const fileName of input.mediaFiles) {
      const tracked = await ctx.db
        .query("agentImportMedia")
        .withIndex("by_import_file", (q) => q.eq("importId", importId).eq("fileName", fileName))
        .unique();
      if (!tracked) throw new Error(`Image ${fileName} is no longer available.`);
    }
  }
  const now = Date.now();
  for (const { card, deckId, input } of prepared) {
    await insertFlashcard(ctx, {
      libraryId: row.libraryId,
      deckId,
      input,
      tags: card.tags,
      now,
      agentConnectionId: row.connectionId,
    });
    await ctx.db.delete(card._id);
  }
  await ctx.db.patch(row._id, {
    materialized: row.materialized + prepared.length,
    updatedAt: now,
    expiresAt: now + STAGING_TTL_MS,
  });
  await bumpRevision(ctx, row.libraryId);
  await ctx.scheduler.runAfter(0, internal.agentImports.materializeNext, { importId });
}
