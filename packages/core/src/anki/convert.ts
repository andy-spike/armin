import { generateReviewUnits, validateContent, type FlashcardContent } from "../flashcard-types";
import { MAX_CONTENT_CHARS, MAX_REVIEW_UNITS_PER_FLASHCARD } from "../limits";
import { htmlToMarkdown } from "./html";
import { classifyNotetype, type NotetypeKind } from "./notetype";
import { ioeGroupKey, prepareIoeGroup, sortIoeNotes } from "./occlusion-enhanced";
import { buildPlan, groupBy } from "./plan";
import {
  contentSize,
  convertTags,
  fitContent,
  flagTags,
  mediaIn,
  ordForSubKey,
  prepareStandard,
  type Content,
  type NoteContext,
} from "./prepare";
import { scheduleCard } from "./schedule";
import { renderCard, stripRepeatedFront, templateRefs } from "./template";
import type {
  AnkiCard,
  AnkiCollection,
  AnkiDeck,
  AnkiNote,
  AnkiNotetype,
  ImportFlashcard,
  ImportOmitted,
  ImportOmittedReason,
  ImportOptions,
  ImportPlan,
  ImportReviewUnit,
  ImportWarningCode,
  NotetypeMapping,
} from "./types";

export { armDeckName, deckSettingsFromConfig, uniqueDeckNames } from "./plan";

type Draft = ImportFlashcard;
type Candidate = { content: Content; cards: AnkiCard[]; key: string; templateOrd: number | null };

export function convertAnkiCollection(
  collection: AnkiCollection,
  options: ImportOptions,
): ImportPlan {
  const mediaNames = new Set(collection.mediaNames);
  const notetypes = new Map(collection.notetypes.map((nt) => [nt.id, nt]));
  const decks = new Map(collection.decks.map((deck) => [deck.id, deck]));
  const wantedDecks = options.deckIds ? new Set(options.deckIds) : null;

  const selectedCards = wantedDecks
    ? collection.cards.filter((card) => wantedDecks.has(card.deckId))
    : collection.cards;
  const cardsByNote = groupBy(selectedCards, (card) => card.noteId);
  const reviewsByCard =
    options.progress === "keep"
      ? groupBy(collection.revlog, (review) => review.cardId)
      : new Map<string, typeof collection.revlog>();
  const notesByType = groupBy(collection.notes, (note) => note.notetypeId);
  const kinds = new Map<string, NotetypeKind>();
  const kindOf = (notetype: AnkiNotetype) => {
    let kind = kinds.get(notetype.id);
    if (!kind) {
      kind = classifyNotetype(notetype, notesByType.get(notetype.id) ?? []);
      kinds.set(notetype.id, kind);
    }
    return kind;
  };

  const warningCounts = new Map<ImportWarningCode, number>();
  const countWarnings = (codes: Iterable<ImportWarningCode>) => {
    for (const code of codes) warningCounts.set(code, (warningCounts.get(code) ?? 0) + 1);
  };

  const drafts: Draft[] = [];
  const omitted: ImportOmitted[] = [];
  const ioeGroups = new Map<
    string,
    {
      notetype: AnkiNotetype;
      kind: Extract<NotetypeKind, { kind: "image_occlusion_enhanced" }>;
      members: { note: AnkiNote; cards: AnkiCard[] }[];
    }
  >();

  const markdownFor =
    (warnings: Set<ImportWarningCode>) =>
    (html: string, plain = false, templateFields?: readonly string[]) =>
      htmlToMarkdown(html, {
        mediaNames,
        warn: (code) => warnings.add(code),
        plain,
        svg: options.rasterizeSvg,
        ...(templateFields ? { template: true, fieldValues: templateFields } : {}),
      }).markdown;

  const omit = (
    note: AnkiNote,
    deckId: string,
    notetypeName: string,
    reason: ImportOmittedReason,
    cardCount: number,
  ) => {
    omitted.push({
      noteId: note.id,
      notetypeId: note.notetypeId,
      notetypeName,
      deckId,
      cardCount,
      reason,
    });
  };

  for (const note of collection.notes) {
    const cards = cardsByNote.get(note.id)?.sort((a, b) => a.ord - b.ord);
    if (!cards?.length) continue;
    const notetype = notetypes.get(note.notetypeId);
    const warnings = new Set<ImportWarningCode>();
    if (!notetype) {
      countWarnings(["empty_note_skipped"]);
      omit(note, cards[0]!.deckId, "", "missing_notetype", cards.length);
      continue;
    }

    const ctx: NoteContext = {
      fieldNames: notetype.fields.map((field) => field.name),
      mediaNames,
      warnings,
      md: markdownFor(warnings),
      svg: Boolean(options.rasterizeSvg),
    };
    const kind = kindOf(notetype);
    if (kind.kind === "unsupported_occlusion") {
      countWarnings(["empty_note_skipped"]);
      omit(note, cards[0]!.deckId, notetype.name, "unsupported_occlusion", cards.length);
      continue;
    }
    if (kind.kind === "image_occlusion_enhanced") {
      const key = `${notetype.id}:${ioeGroupKey(note, kind)}`;
      const group = ioeGroups.get(key) ?? { notetype, kind, members: [] };
      group.members.push({ note, cards });
      ioeGroups.set(key, group);
      continue;
    }
    const mapping = options.notetypeMappings?.[notetype.id];

    let candidates: Candidate[] = [];
    if (kind.kind === "custom" && mapping && mapping.kind !== "template") {
      const content = mappedContent(note, mapping, ctx);
      if (content) candidates = [{ content, cards, key: note.id, templateOrd: cards[0]!.ord }];
    } else if (kind.kind === "custom") {
      candidates = renderCustomNotetypeCards(
        note,
        notetype,
        Boolean(kind.mirrored),
        cards,
        decks,
        ctx,
      );
      if (candidates.length > 0) warnings.add("custom_notetype_rendered");
    } else {
      const prepared = prepareStandard(note, kind, ctx);
      if (prepared.ok) {
        candidates = prepared.flashcards.map((item) => ({
          content: item.content,
          cards,
          key: note.id,
          templateOrd: null,
        }));
      }
    }

    const flags = flagTags(cards);
    if (flags.length > 0) warnings.add("flags_as_tags");
    const { tags, trimmed } = convertTags([...note.tags, ...flags]);
    let produced = 0;
    for (const candidate of candidates) {
      const draft = finishFlashcard(candidate, tags, collection, options, reviewsByCard, warnings);
      if (!draft) continue;
      draft.source = {
        noteId: note.id,
        notetypeId: note.notetypeId,
        ankiCardIds: candidate.cards.map((card) => card.id),
      };
      drafts.push(draft);
      produced++;
    }
    if (produced === 0) {
      const reasons = (["missing_media", "unsupported_image_removed"] as const).filter((code) =>
        warnings.has(code),
      );
      countWarnings(["empty_note_skipped", ...reasons]);
      const reason = omissionReason(warnings, kind.kind === "custom");
      omit(note, cards[0]!.deckId, notetype.name, reason, cards.length);
      continue;
    }
    if (trimmed) warnings.add("tags_trimmed");
    countWarnings(warnings);
  }

  for (const { notetype, kind, members } of ioeGroups.values()) {
    const notes = sortIoeNotes(
      members.map((member) => member.note),
      kind,
    );
    const cardsOf = new Map(members.map((member) => [member.note.id, member.cards]));
    const warnings = new Set<ImportWarningCode>();
    const prepared = prepareIoeGroup(notes, kind, {
      fieldNames: notetype.fields.map((field) => field.name),
      mediaNames,
      svg: Boolean(options.rasterizeSvg),
      masks: collection.occlusionMasks ?? {},
      md: markdownFor(warnings),
    });
    for (const code of prepared.warnings) warnings.add(code);
    let draft: Draft | null = null;
    if (prepared.ok) {
      const cards = notes.map((note, index) => ({ ...cardsOf.get(note.id)![0]!, ord: index }));
      const flags = flagTags(cards);
      if (flags.length > 0) warnings.add("flags_as_tags");
      const { tags, trimmed } = convertTags([...notes.flatMap((note) => note.tags), ...flags]);
      if (trimmed) warnings.add("tags_trimmed");
      const candidate = { content: prepared.content, cards, key: notes[0]!.id, templateOrd: null };
      draft = finishFlashcard(candidate, tags, collection, options, reviewsByCard, warnings);
      if (draft && prepared.ok) {
        draft.source = {
          noteId: notes[0]!.id,
          notetypeId: notetype.id,
          ankiCardIds: cards.map((card) => card.id),
        };
        drafts.push(draft);
      }
    }
    for (const [index, note] of notes.entries()) {
      const cards = cardsOf.get(note.id)!;
      if (draft && prepared.ok) {
        countWarnings(warnings);
        if (prepared.approximated[index]) countWarnings(["occlusion_shape_approximated"]);
        continue;
      }
      const reasons = (["missing_media", "unsupported_image_removed"] as const).filter((code) =>
        warnings.has(code),
      );
      countWarnings(["empty_note_skipped", ...reasons]);
      const reason = prepared.ok ? "empty_content" : prepared.reason;
      omit(note, cards[0]!.deckId, notetype.name, reason, cards.length);
    }
  }

  return buildPlan(collection, decks, drafts, warningCounts, omitted, options);
}

function mappedContent(
  note: AnkiNote,
  mapping: Exclude<NotetypeMapping, { kind: "template" }>,
  ctx: NoteContext,
): Content | null {
  const side = (indexes: number[]) =>
    indexes
      .map((index) => ctx.md(note.fields[index] ?? ""))
      .filter(Boolean)
      .join("\n\n");
  const front = side(mapping.front);
  if (!front) return null;
  if (mapping.kind === "type_answer") {
    const answer = ctx.md(note.fields[mapping.answer] ?? "", true).trim();
    return answer
      ? { type: "type_answer", content: { prompt: front, answer, acceptedAnswers: [] } }
      : null;
  }
  const back = side(mapping.back);
  return back ? { type: mapping.kind, content: { front, back } } : null;
}

function renderCustomNotetypeCards(
  note: AnkiNote,
  notetype: AnkiNotetype,
  mirrored: boolean,
  cards: AnkiCard[],
  decks: Map<string, AnkiDeck>,
  ctx: NoteContext,
) {
  const fields = new Map(notetype.fields.map((field, i) => [field.name, note.fields[i] ?? ""]));
  const fieldValues = [...fields.values()];
  const md = (html: string, plain = false) => ctx.md(html, plain, fieldValues);
  const candidates: Candidate[] = [];
  for (const card of cards) {
    const template =
      notetype.templates.find((t) => t.ord === card.ord) ?? notetype.templates[card.ord];
    if (!template) continue;
    const deckName = decks.get(card.deckId)?.name ?? "Default";
    const rendered = renderCard(notetype, template, {
      fields,
      deck: deckName,
      subdeck: deckName.split("::").pop() ?? deckName,
      clozeNum: card.ord + 1,
      fieldIsUsable: (html) => Boolean(md(html).trim()),
    });
    if (!rendered) continue;
    if (rendered.tts) ctx.warnings.add("tts_removed");
    if ("unusableFront" in rendered) {
      ctx.warnings.add("required_content_card_skipped");
      continue;
    }
    const front = md(rendered.front);
    if (!front) continue;
    const base = { cards: [card], key: `${note.id}:${card.ord}`, templateOrd: card.ord };
    const typeField = templateRefs(template.qfmt).typeField;
    if (typeField) {
      const answer = md(fields.get(typeField) ?? "", true).trim();
      if (answer) {
        const content = { prompt: front, answer, acceptedAnswers: [] };
        candidates.push({ ...base, content: { type: "type_answer", content } });
      }
      continue;
    }
    const back = rendered.answerRule
      ? md(rendered.back)
      : stripRepeatedFront(front, md(rendered.back));
    if (back) candidates.push({ ...base, content: { type: "basic", content: { front, back } } });
  }

  if (
    mirrored &&
    candidates.length === 2 &&
    candidates[0]!.templateOrd !== candidates[1]!.templateOrd &&
    candidates.every((candidate) => candidate.content.type === "basic")
  ) {
    const [forward, reverse] = candidates.sort((a, b) => a.templateOrd! - b.templateOrd!);
    const sides = (candidate: Candidate) => {
      const { front, back } = candidate.content.content as { front: string; back: string };
      return [front, back].map((side) => side.replace(/\s+/g, " ").trim());
    };
    const [forwardFront, forwardBack] = sides(forward!);
    const [reverseFront, reverseBack] = sides(reverse!);
    if (forwardFront !== reverseBack || forwardBack !== reverseFront) return candidates;
    return [
      {
        content: { type: "basic_reversed" as const, content: forward!.content.content },
        cards: [...forward!.cards, ...reverse!.cards],
        key: note.id,
        templateOrd: forward!.templateOrd,
      },
    ];
  }
  return candidates;
}

function omissionReason(warnings: Set<ImportWarningCode>, isCustom: boolean): ImportOmittedReason {
  if (warnings.has("missing_media")) return "missing_image";
  if (warnings.has("unsupported_image_removed")) return "unsupported_image";
  if (warnings.has("required_content_card_skipped") || isCustom) return "unusable_template";
  return "empty_content";
}

function finishFlashcard(
  candidate: Candidate,
  tags: string[],
  collection: AnkiCollection,
  options: ImportOptions,
  reviewsByCard: Map<string, AnkiCollection["revlog"]>,
  warnings: Set<ImportWarningCode>,
): Draft | null {
  const { type } = candidate.content;
  let content: FlashcardContent;
  try {
    content = validateContent(type, candidate.content.content);
    const fitted = fitContent(type, content);
    if (fitted.truncated) {
      warnings.add("content_truncated");
      content = validateContent(type, fitted.content);
    }
    if (contentSize(content) > MAX_CONTENT_CHARS) return null;
  } catch {
    return null;
  }

  const specs = generateReviewUnits(type, content);
  if (specs.length === 0 || specs.length > MAX_REVIEW_UNITS_PER_FLASHCARD) return null;

  const byOrd = new Map(candidate.cards.map((card) => [card.ord, card]));
  const units: ImportReviewUnit[] = specs.map((spec) => {
    const ord = ordForSubKey(type, spec.subKey, candidate.templateOrd);
    const card = ord === null ? undefined : byOrd.get(ord);
    if (!card || options.progress !== "keep")
      return { subKey: spec.subKey, schedule: null, logs: [] };
    const { schedule, logs } = scheduleCard(
      card,
      reviewsByCard.get(card.id) ?? [],
      collection.createdAt,
    );
    const buried = card.queue === -2 || card.queue === -3;
    return { subKey: spec.subKey, schedule, logs, ...(buried ? { buried } : {}) };
  });
  const positions = candidate.cards.filter((card) => card.type === 0).map((card) => card.due);

  return {
    key: candidate.key,
    deckKey: candidate.cards[0].deckId,
    type,
    content,
    tags,
    archived: candidate.cards.every((card) => card.queue === -1),
    units,
    media: mediaIn(content),
    newPosition: positions.length > 0 ? Math.min(...positions) : null,
  };
}
