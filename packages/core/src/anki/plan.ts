import {
  MAX_IMPORT_REVIEW_LOGS,
  MAX_INTERVAL_MAX,
  MAX_NAME_CHARS,
  MAX_TAGS_PER_FLASHCARD,
  RETENTION_MAX,
  RETENTION_MIN,
} from "../limits";
import { MAX_FLASHCARDS_PER_DECK, MAX_REVIEW_UNITS_PER_DECK } from "../plans";
import { cut } from "./prepare";
import type {
  AnkiCollection,
  AnkiDeck,
  AnkiDeckConfig,
  ImportDeck,
  ImportDeckSettings,
  ImportFlashcard,
  ImportOmitted,
  ImportOptions,
  ImportPlan,
  ImportWarning,
  ImportWarningCode,
} from "./types";

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;

const WARNING_MESSAGES: Record<ImportWarningCode, (count: number) => string> = {
  math_unsupported: (n) =>
    `Equations in ${plural(n, "note")} contain invalid or unsupported math syntax; their source is kept with a warning.`,
  audio_removed: (n) =>
    `Audio in a format Armin can't play (such as WMA or AMR) was removed from ${plural(n, "note")}.`,
  tts_removed: (n) =>
    `Text-to-speech in ${plural(n, "note")} was left out; Armin plays recorded audio only.`,
  video_removed: (n) => `Video was removed from ${plural(n, "note")} (Armin doesn't play video).`,
  unsupported_image_removed: (n) =>
    `Images in an unsupported format (such as SVG) were removed from ${plural(n, "note")}.`,
  missing_media: (n) =>
    `Images or audio files missing from the package were removed from ${plural(n, "note")}.`,
  math_as_text: (n) =>
    `Legacy [latex] content in ${plural(n, "note")} is kept as source; full LaTeX documents are not supported.`,
  nested_cloze_flattened: (n) =>
    `Nested cloze deletions in ${plural(n, "note")} were flattened into separate deletions.`,
  shared_cloze_narrowed: (n) =>
    `Cloze deletions shared by several cards ({{c1,2::…}}) in ${plural(n, "note")} now belong to the first of those cards only.`,
  occlusion_shape_approximated: (n) =>
    `Occlusion shapes in ${plural(n, "note")} were approximated by rectangles.`,
  occlusion_labels_removed: (n) =>
    `Text labels drawn on occlusion images in ${plural(n, "note")} were left out; the masks are kept.`,
  custom_notetype_rendered: (n) =>
    `${plural(n, "note")} with a custom notetype became flashcards from the rendered templates.`,
  audio_only_card_skipped: (n) =>
    `Cards that only play audio on the front were skipped in ${plural(n, "note")} (Armin has no audio yet).`,
  additional_fields_added: (n) =>
    `Additional cloze fields from ${plural(n, "note")} were added to the answer.`,
  additional_fields_omitted: (n) =>
    `Populated additional cloze fields in ${plural(n, "note")} could not be imported.`,
  required_content_card_skipped: (n) =>
    `Cards whose required front content could not be imported were skipped in ${plural(n, "note")}.`,
  empty_note_skipped: (n) =>
    `${plural(n, "note")} with empty required content (or an unusable image) was skipped.`,
  content_truncated: (n) => `${plural(n, "note")} exceeded Armin's size limits and was shortened.`,
  tags_trimmed: (n) =>
    `Tags on ${plural(n, "note")} were shortened or limited to ${MAX_TAGS_PER_FLASHCARD} per card.`,
  scripts_removed: (n) => `Scripts and styles were removed from ${plural(n, "note")}.`,
  flags_as_tags: (n) =>
    `Flags on ${plural(n, "note")} became tags such as flag::red, so you can still filter by them.`,
};

export function groupBy<Item>(items: readonly Item[], keyOf: (item: Item) => string) {
  const groups = new Map<string, Item[]>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return groups;
}

export function uniqueDeckNames(decks: readonly { name: string }[]) {
  const used = new Set<string>();
  return decks.map((deck) => {
    let name = deck.name;
    for (let n = 2; used.has(name.toLowerCase()); n++) {
      const suffix = ` (${n})`;
      let base = deck.name.slice(0, MAX_NAME_CHARS - suffix.length);
      if (/[\ud800-\udbff]$/.test(base)) base = base.slice(0, -1);
      name = `${base.trimEnd()}${suffix}`;
    }
    used.add(name.toLowerCase());
    return name;
  });
}

export function armDeckName(ankiPath: string) {
  const parts = ankiPath
    .split("::")
    .map((part) => part.trim())
    .filter(Boolean);
  return cut(parts.join(" › ") || "Untitled", MAX_NAME_CHARS).trim() || "Untitled";
}

function formatSteps(minutes: number[] | null) {
  if (minutes === null) return null;
  if (minutes.length === 0) return "";
  const maxMinutes = 365 * 1440;
  const steps = minutes
    .filter((step) => Number.isFinite(step) && step > 0)
    .slice(0, 10)
    .map((step) => Math.max(1, Math.min(maxMinutes, Math.round(step))));
  if (steps.length === 0) return null;
  return steps
    .map((mins) =>
      mins % 1440 === 0 ? `${mins / 1440}d` : mins % 60 === 0 ? `${mins / 60}h` : `${mins}m`,
    )
    .join(", ");
}

export function deckSettingsFromConfig(config: AnkiDeckConfig): ImportDeckSettings | undefined {
  const retention =
    config.desiredRetention === null ? null : Math.round(config.desiredRetention * 100) / 100;
  const params = config.fsrsParams.map((value) => Math.round(value * 10_000) / 10_000);
  const settings: ImportDeckSettings = {
    requestRetention:
      retention !== null && retention >= RETENTION_MIN && retention <= RETENTION_MAX
        ? retention
        : null,
    maximumInterval:
      config.maximumInterval !== null && config.maximumInterval >= 1
        ? Math.min(MAX_INTERVAL_MAX, Math.round(config.maximumInterval))
        : null,
    learningSteps: formatSteps(config.learnSteps),
    relearningSteps: formatSteps(config.relearnSteps),
    weights:
      [17, 19, 21].includes(params.length) && params.every(Number.isFinite)
        ? JSON.stringify(params)
        : null,
  };
  return Object.values(settings).some((value) => value !== null) ? settings : undefined;
}

type Draft = ImportFlashcard;

type DraftGroup = {
  drafts: Draft[];
  reviewUnits: number;
  due: number;
  newPosition: number;
};

const unitCount = (drafts: readonly Draft[]) =>
  drafts.reduce((total, draft) => total + draft.units.length, 0);

function packNotes(drafts: readonly Draft[], cardCap: number, unitCap: number) {
  const groups = new Map<string, DraftGroup>();
  for (const draft of drafts) {
    const noteId = draft.source?.noteId ?? draft.key;
    let group = groups.get(noteId);
    if (!group) {
      group = { drafts: [], reviewUnits: 0, due: Infinity, newPosition: Infinity };
      groups.set(noteId, group);
    }
    group.drafts.push(draft);
    group.reviewUnits += draft.units.length;
    for (const unit of draft.units)
      if (unit.schedule) group.due = Math.min(group.due, unit.schedule.due);
    if (draft.newPosition != null)
      group.newPosition = Math.min(group.newPosition, draft.newPosition);
  }
  const compare = (x: number, y: number) => (x < y ? -1 : x > y ? 1 : 0);
  const ordered = [...groups.values()].sort(
    (a, b) => compare(a.due, b.due) || compare(a.newPosition, b.newPosition),
  );
  const parts: Draft[][] = [];
  let current: Draft[] = [];
  let units = 0;
  for (const group of ordered) {
    if (
      current.length > 0 &&
      (current.length + group.drafts.length > cardCap || units + group.reviewUnits > unitCap)
    ) {
      parts.push(current);
      current = [];
      units = 0;
    }
    current.push(...group.drafts);
    units += group.reviewUnits;
  }
  if (current.length > 0) parts.push(current);
  return parts;
}

function limitDrafts(drafts: Draft[], limit: NonNullable<ImportOptions["limit"]>) {
  const first = packNotes(drafts, limit.flashcards, limit.reviewUnits)[0] ?? [];
  const fits = first.length <= limit.flashcards && unitCount(first) <= limit.reviewUnits;
  return fits ? first : [];
}

function trimReviewLogs(drafts: Draft[], max: number) {
  const logs = drafts.flatMap((draft) => draft.units.flatMap((unit) => unit.logs));
  if (logs.length <= max) return 0;
  const keep = new Set(logs.sort((a, b) => b.review - a.review).slice(0, max));
  for (const draft of drafts)
    for (const unit of draft.units) unit.logs = unit.logs.filter((log) => keep.has(log));
  return logs.length - max;
}

export function buildPlan(
  collection: AnkiCollection,
  decks: Map<string, AnkiDeck>,
  allDrafts: Draft[],
  warningCounts: Map<ImportWarningCode, number>,
  omitted: ImportOmitted[],
  options: ImportOptions,
): ImportPlan {
  const drafts = options.limit ? limitDrafts(allDrafts, options.limit) : allDrafts;
  const reviewLogsDropped = trimReviewLogs(drafts, MAX_IMPORT_REVIEW_LOGS);
  const draftsByDeck = groupBy(drafts, (draft) => draft.deckKey);

  const configs = new Map((collection.deckConfigs ?? []).map((config) => [config.id, config]));
  const importDecks: ImportDeck[] = [];
  const seen = new Set<string>();
  const add = (id: string, ankiName: string) => {
    const deckDrafts = draftsByDeck.get(id) ?? [];
    if (deckDrafts.length === 0 || seen.has(id)) return;
    seen.add(id);
    const configId = decks.get(id)?.configId;
    const config = configId ? configs.get(configId) : undefined;
    const settings = config ? deckSettingsFromConfig(config) : undefined;
    const base: ImportDeck = {
      key: id,
      name: armDeckName(ankiName),
      ankiName,
      cardCount: deckDrafts.length,
      ...(settings ? { settings } : {}),
      ...(config && (config.newPerDay !== null || config.reviewsPerDay !== null)
        ? {
            ankiLimits: {
              newPerDay: config.newPerDay,
              reviewsPerDay: config.reviewsPerDay,
              preset: config.name,
            },
          }
        : {}),
    };
    const units = unitCount(deckDrafts);
    if (deckDrafts.length <= MAX_FLASHCARDS_PER_DECK && units <= MAX_REVIEW_UNITS_PER_DECK) {
      importDecks.push(base);
      return;
    }
    const parts = packNotes(deckDrafts, MAX_FLASHCARDS_PER_DECK, MAX_REVIEW_UNITS_PER_DECK);
    const cap = deckDrafts.length > MAX_FLASHCARDS_PER_DECK ? "flashcards" : "reviewUnits";
    parts.forEach((partDrafts, index) => {
      const suffix = ` (${index + 1} of ${parts.length})`;
      const key = `${id}#${index + 1}`;
      for (const draft of partDrafts) draft.deckKey = key;
      importDecks.push({
        ...base,
        key,
        name: `${cut(base.name, MAX_NAME_CHARS - suffix.length).trimEnd()}${suffix}`,
        cardCount: partDrafts.length,
        split: { key: id, parts: parts.length, cards: deckDrafts.length, cap },
      });
    });
  };
  for (const deck of collection.decks) add(deck.id, deck.name);
  for (const id of draftsByDeck.keys()) add(id, decks.get(id)?.name ?? "Default");

  const uniqueNames = uniqueDeckNames(importDecks);
  importDecks.forEach((deck, index) => (deck.name = uniqueNames[index]!));

  const warnings: ImportWarning[] = [...warningCounts]
    .map(([code, count]) => ({ code, count, message: WARNING_MESSAGES[code](count) }))
    .sort((a, b) => b.count - a.count);

  const byType: ImportPlan["totals"]["byType"] = {};
  const media = new Set<string>();
  let reviewUnits = 0;
  let reviewLogs = 0;
  for (const draft of drafts) {
    byType[draft.type] = (byType[draft.type] ?? 0) + 1;
    reviewUnits += draft.units.length;
    for (const unit of draft.units) reviewLogs += unit.logs.length;
    for (const name of draft.media) media.add(name);
  }

  return {
    decks: importDecks,
    flashcards: drafts,
    warnings,
    ...(omitted.length > 0 ? { omitted } : {}),
    ...(options.limit ? { limit: { leftOut: allDrafts.length - drafts.length } } : {}),
    ...(reviewLogsDropped > 0 ? { reviewLogsDropped } : {}),
    totals: {
      flashcards: drafts.length,
      reviewUnits,
      reviewLogs,
      mediaFiles: media.size,
      byType,
    },
  };
}
