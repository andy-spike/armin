import type { FlashcardContent, FlashcardType } from "../flashcard-types";
import {
  MAX_CONTENT_CHARS,
  MAX_REVIEW_UNITS_PER_FLASHCARD,
  MAX_TAG_CHARS,
  MAX_TAGS_PER_FLASHCARD,
} from "../limits";
import { normalizeTags } from "../study";
import { convertAnkiCloze, dropEmptyClozes, limitClozeClusters } from "./cloze";
import { decodeEntities, decodeMediaName, inspectImage } from "./html";
import type { NotetypeKind } from "./notetype";
import { parseOcclusion } from "./occlusion";
import { escapeHtml, isFieldEmpty } from "./template";
import type { AnkiCard, AnkiNote, ImportWarningCode } from "./types";

const MEDIA_REF_LENGTH = "armin-media:".length + 64 + ".webp".length;
const PLACEHOLDER_RE = /anki-media:([^)\s"\\]+)/g;
const FLAG_NAMES = ["", "red", "orange", "green", "blue", "pink", "turquoise", "purple"];
const IMG_SRC_RE = /<img\b[^>]*?\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i;

const SHRINKABLE: Record<FlashcardType, string[]> = {
  basic: ["front", "back"],
  basic_reversed: ["front", "back"],
  cloze: ["extra", "text"],
  type_answer: ["prompt"],
  image_occlusion: ["extra", "header"],
  concept: [],
};

export type Content = { type: FlashcardType; content: FlashcardContent };

export type NoteContext = {
  fieldNames: string[];
  mediaNames: ReadonlySet<string>;
  warnings: Set<ImportWarningCode>;
  md: (html: string, plain?: boolean, templateFields?: readonly string[]) => string;
  svg: boolean;
};

export type Prepared =
  | { ok: true; flashcards: { content: Content; ord: number | null }[] }
  | { ok: false };

const EMPTY: Prepared = { ok: false };

export function cut(text: string, length: number) {
  const end = length > 0 && /[\ud800-\udbff]/.test(text[length - 1] ?? "") ? length - 1 : length;
  return text.slice(0, Math.max(0, end));
}

export function flagTags(cards: AnkiCard[]) {
  const names = new Set<string>();
  for (const card of cards) {
    const name = FLAG_NAMES[(card.flags ?? 0) & 7];
    if (name) names.add(`flag::${name}`);
  }
  return [...names];
}

export function mediaIn(content: FlashcardContent) {
  const names = new Set<string>();
  for (const match of JSON.stringify(content).matchAll(PLACEHOLDER_RE))
    names.add(decodeMediaName(match[1]));
  return [...names];
}

export function contentSize(content: FlashcardContent) {
  return JSON.stringify(content).replace(PLACEHOLDER_RE, "x".repeat(MEDIA_REF_LENGTH)).length;
}

function closeCut(text: string) {
  let out = text;
  const brace = out.lastIndexOf("{{");
  if (brace > out.lastIndexOf("}}")) out = out.slice(0, brace);
  const image = out.lastIndexOf("![");
  if (image > out.lastIndexOf(")")) out = out.slice(0, image);
  return `${out.replace(/[\\\s]+$/, "")}…`;
}

export function fitContent(type: FlashcardType, content: FlashcardContent) {
  let current = { ...content } as Record<string, unknown>;
  let truncated = false;
  for (let attempt = 0; attempt < 20; attempt++) {
    const excess = contentSize(current as FlashcardContent) - MAX_CONTENT_CHARS;
    if (excess <= 0) return { content: current as FlashcardContent, truncated };
    const fields = SHRINKABLE[type].filter(
      (key) => typeof current[key] === "string" && (current[key] as string).length > 1,
    );
    const target =
      type === "cloze" && fields.includes("extra")
        ? "extra"
        : fields.sort((a, b) => (current[b] as string).length - (current[a] as string).length)[0];
    if (!target) break;
    const value = current[target] as string;
    const shortened = closeCut(cut(value, value.length - excess - 16));
    current = { ...current, [target]: shortened.length > 1 ? shortened : "" };
    truncated = true;
    if (!current[target]) delete current[target];
  }
  return { content: current as FlashcardContent, truncated };
}

export function prepareStandard(note: AnkiNote, kind: NotetypeKind, ctx: NoteContext): Prepared {
  const field = (index: number | null) => (index === null ? "" : (note.fields[index] ?? ""));
  switch (kind.kind) {
    case "basic":
    case "basic_reversed":
    case "optional_reversed": {
      const front = ctx.md(field(kind.front));
      const back = ctx.md(field(kind.back));
      if (!front || !back) return EMPTY;
      const reversed =
        kind.kind === "basic_reversed" ||
        (kind.kind === "optional_reversed" && !isFieldEmpty(field(kind.reverse)));
      return {
        ok: true,
        flashcards: [
          {
            ord: null,
            content: { type: reversed ? "basic_reversed" : "basic", content: { front, back } },
          },
        ],
      };
    }
    case "type_answer": {
      const prompt = ctx.md(field(kind.front));
      const answer = ctx.md(field(kind.answer), true).trim();
      if (!prompt || !answer) return EMPTY;
      return {
        ok: true,
        flashcards: [
          {
            ord: null,
            content: {
              type: "type_answer",
              content: { prompt, answer, acceptedAnswers: [] },
            },
          },
        ],
      };
    }
    case "cloze":
      return prepareCloze(note, kind, ctx);
    case "image_occlusion":
      return prepareOcclusion(note, kind, ctx);
    case "image_occlusion_enhanced":
    case "unsupported_occlusion":
    case "custom":
      return EMPTY;
  }
}

function prepareCloze(
  note: AnkiNote,
  kind: Extract<NotetypeKind, { kind: "cloze" }>,
  ctx: NoteContext,
): Prepared {
  const converted = convertAnkiCloze(note.fields[kind.text] ?? "");
  if (converted.nested) ctx.warnings.add("nested_cloze_flattened");
  if (converted.shared) ctx.warnings.add("shared_cloze_narrowed");
  let text = dropEmptyClozes(ctx.md(converted.text));
  const limited = limitClozeClusters(text, MAX_REVIEW_UNITS_PER_FLASHCARD);
  if (limited.trimmed) ctx.warnings.add("content_truncated");
  text = limited.text;
  if (!text.trim()) return EMPTY;
  const extraParts = [kind.extra === null ? "" : ctx.md(note.fields[kind.extra] ?? "")];
  for (const [index, field] of note.fields.entries()) {
    if (index === kind.text || index === kind.extra) continue;
    const markdown = ctx.md(field);
    if (!markdown.trim()) {
      if (!isFieldEmpty(field)) ctx.warnings.add("additional_fields_omitted");
      continue;
    }
    const label = ctx.md(escapeHtml(ctx.fieldNames[index] || `Field ${index + 1}`));
    extraParts.push(`### ${label}\n\n${markdown}`);
    ctx.warnings.add("additional_fields_added");
  }
  const extra = extraParts.filter(Boolean).join("\n\n");
  return {
    ok: true,
    flashcards: [
      {
        ord: null,
        content: {
          type: "cloze",
          content: { text, ...(extra ? { extra } : {}) } as FlashcardContent,
        },
      },
    ],
  };
}

function prepareOcclusion(
  note: AnkiNote,
  kind: Extract<NotetypeKind, { kind: "image_occlusion" }>,
  ctx: NoteContext,
): Prepared {
  const parsed = parseOcclusion(note.fields[kind.occlusion] ?? "");
  const source = IMG_SRC_RE.exec(note.fields[kind.image] ?? "");
  if (parsed.masks.length === 0 || !source) return EMPTY;
  const image = inspectImage(
    decodeEntities(source[1] ?? source[2] ?? source[3] ?? ""),
    ctx.mediaNames,
    ctx.svg,
  );
  if (!image.ok) {
    ctx.warnings.add(image.reason);
    return EMPTY;
  }
  const masks = parsed.masks.slice(0, MAX_REVIEW_UNITS_PER_FLASHCARD);
  if (masks.length < parsed.masks.length) ctx.warnings.add("content_truncated");
  if (masks.some((mask) => mask.approximated)) ctx.warnings.add("occlusion_shape_approximated");
  if (parsed.labels > 0) ctx.warnings.add("occlusion_labels_removed");
  const markdown = (index: number | null) =>
    index === null ? "" : ctx.md(note.fields[index] ?? "").trim();
  const header = markdown(kind.header);
  const extra = [
    markdown(kind.extra),
    ...kind.others.map((index) => {
      const value = markdown(index);
      const name = ctx.md(escapeHtml(ctx.fieldNames[index]?.trim() || `Field ${index + 1}`));
      return value ? `**${name.trim()}**\n\n${value}` : "";
    }),
  ]
    .filter(Boolean)
    .join("\n\n");
  return {
    ok: true,
    flashcards: [
      {
        ord: null,
        content: {
          type: "image_occlusion",
          content: {
            baseImage: image.placeholder,
            masks: masks.map((mask) => ({
              id: `c${mask.num}`,
              geometry: mask.box,
              ...(mask.parts ? { parts: mask.parts } : {}),
            })),
            ...(header ? { header } : {}),
            ...(extra ? { extra } : {}),
            revealMode: parsed.hideAll ? "hide_all" : "hide_one",
          },
        },
      },
    ],
  };
}

export function convertTags(tags: string[]) {
  let trimmed = false;
  const shortened = normalizeTags(tags).map((tag) => {
    if (tag.length <= MAX_TAG_CHARS) return tag;
    trimmed = true;
    return cut(tag, MAX_TAG_CHARS).trim();
  });
  const unique = normalizeTags(shortened);
  if (unique.length > MAX_TAGS_PER_FLASHCARD) trimmed = true;
  return { tags: unique.slice(0, MAX_TAGS_PER_FLASHCARD), trimmed };
}

export function ordForSubKey(type: FlashcardType, subKey: string, templateOrd: number | null) {
  if (type === "cloze" || type === "image_occlusion") {
    const number = Number(subKey.slice(1));
    return Number.isInteger(number) && number >= 1 ? number - 1 : null;
  }
  if (type === "basic_reversed" && subKey === "rev") return 1;
  return templateOrd ?? 0;
}
