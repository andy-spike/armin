import { splitMath } from "@armin/core/math";
import { MEDIA_EXT_PATTERN, MEDIA_REF_PREFIX } from "@armin/core/media-ref";

export type MathToken = { tex: string; display: boolean };

export type CardBlock =
  | { kind: "paragraph" | "heading" | "quote"; text: string }
  | { kind: "list"; ordered: boolean; start: number; items: string[] }
  | { kind: "code"; text: string }
  | { kind: "math"; index: number }
  | { kind: "image"; alt: string; fileName: string }
  | { kind: "audio"; label: string; fileName: string };

export type InlinePart =
  | { kind: "text" | "strong" | "em" | "strike" | "code"; text: string }
  | { kind: "blank" }
  | { kind: "math"; index: number };

const MEDIA_LINK_PATTERN = `!?\\[([^\\]]*)\\]\\(${MEDIA_REF_PREFIX}([a-f0-9]{64}\\.(?:${MEDIA_EXT_PATTERN}))[^)]*\\)`;
const AUDIO_EXT_RE = /\.(?:mp3|ogg|m4a|wav|flac|aac)$/i;
const ESCAPED_RE = /\\([\\`*_{}[\]()#+\-.!$~|<>])/g;
const GUARDED_RE = /[\uE100-\uE17F]/g;
const MATH_RE = /\uE000(\d+)\uE001/;
const DISPLAY_LINE_RE = /^\s*\uE000(\d+)\uE001\s*$/;
const INLINE_RE =
  /(\uE000\d+\uE001|`[^`]+`|\*\*[^\n]+?\*\*|__[^\n]+?__|~~[^\n]+?~~|\*[^*\n]+\*|\b_[^_\n]+_\b|\[[^\]\n]+\]\([^)\s]+\)|\[…\])/;

function guardEscapes(text: string) {
  return text.replace(ESCAPED_RE, (_, char: string) =>
    String.fromCharCode(0xe100 + char.charCodeAt(0)),
  );
}

function restore(text: string, literal = false) {
  return text.replace(GUARDED_RE, (char) => {
    const original = String.fromCharCode(char.charCodeAt(0) - 0xe100);
    return literal ? `\\${original}` : original;
  });
}

function extractMath(source: string) {
  const math: MathToken[] = [];
  let text = "";
  for (const part of splitMath(source)) {
    if (part.kind === "text") {
      text += guardEscapes(part.raw);
      continue;
    }
    const token = `\uE000${math.length}\uE001`;
    math.push({ tex: part.tex, display: part.display });
    text += part.display ? `\n\n${token}\n\n` : token;
  }
  return { text: text.replace(/<br\s*\/?>/gi, "\n"), math };
}

function parseTextBlocks(text: string): CardBlock[] {
  const blocks: CardBlock[] = [];
  let open: CardBlock | null = null;
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (open?.kind !== "list") open = null;
      continue;
    }
    const display = DISPLAY_LINE_RE.exec(line);
    if (display) {
      blocks.push({ kind: "math", index: Number(display[1]) });
      open = null;
      continue;
    }
    const heading = /^#{1,6}\s+(.+)$/.exec(trimmed);
    if (heading) {
      blocks.push({ kind: "heading", text: heading[1] });
      open = null;
      continue;
    }
    if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      open = null;
      continue;
    }
    const item = /^(?:[-*+]|(\d+)[.)])\s+(.+)$/.exec(trimmed);
    if (item) {
      const ordered = item[1] !== undefined;
      if (open?.kind === "list" && open.ordered === ordered) {
        open.items.push(item[2]);
      } else {
        open = {
          kind: "list",
          ordered,
          start: ordered ? Number(item[1]) : 1,
          items: [item[2]],
        };
        blocks.push(open);
      }
      continue;
    }
    const quote = /^>\s?(.*)$/.exec(trimmed);
    const kind = quote ? "quote" : "paragraph";
    const content = quote ? quote[1] : trimmed;
    if (open?.kind === kind) {
      open.text += `\n${content}`;
    } else if (open?.kind === "list" && /^\s/.test(line)) {
      open.items[open.items.length - 1] += `\n${content}`;
    } else {
      open = { kind, text: content };
      blocks.push(open);
    }
  }
  return blocks;
}

const MAX_CACHE = 250;
const cardCache = new Map<string, { blocks: CardBlock[]; math: MathToken[] }>();
const previewCache = new Map<string, { line: string; math: MathToken[] }>();

function lruSet<T>(map: Map<string, T>, key: string, value: T) {
  if (map.has(key)) map.delete(key);
  map.set(key, value);
  while (map.size > MAX_CACHE) {
    const oldest = map.keys().next().value;
    if (oldest === undefined) break;
    map.delete(oldest);
  }
}

export function parseCard(source: string) {
  const cached = cardCache.get(source);
  if (cached) return cached;
  const { text, math } = extractMath(source);
  const blocks: CardBlock[] = [];
  const special = new RegExp(`\`\`\`[^\\n\`]*\\n?([\\s\\S]*?)\`\`\`|${MEDIA_LINK_PATTERN}`, "g");
  let cursor = 0;
  let match = special.exec(text);
  while (match) {
    blocks.push(...parseTextBlocks(text.slice(cursor, match.index)));
    if (match[3]) {
      if (AUDIO_EXT_RE.test(match[3])) {
        blocks.push({
          kind: "audio",
          label: restore(match[2]) || "Play audio",
          fileName: match[3],
        });
      } else {
        blocks.push({
          kind: "image",
          alt: restore(match[2]) || "Flashcard image",
          fileName: match[3],
        });
      }
    } else {
      blocks.push({ kind: "code", text: restore(match[1], true).replace(/\n$/, "") });
    }
    cursor = match.index + match[0].length;
    match = special.exec(text);
  }
  blocks.push(...parseTextBlocks(text.slice(cursor)));
  const result = { blocks, math };
  lruSet(cardCache, source, result);
  return result;
}

export function parsePreview(source: string) {
  const cached = previewCache.get(source);
  if (cached) return cached;
  const { text, math } = extractMath(source);
  const line = text
    .replace(new RegExp(MEDIA_LINK_PATTERN, "g"), (_, alt: string, file: string) =>
      AUDIO_EXT_RE.test(file) ? alt || "Audio" : alt || "Image",
    )
    .replace(/```[^\n`]*\n?/g, " ")
    .replace(/^\s*(?:#{1,6}|>|[-*+]|\d+[.)])\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  const result = { line, math };
  lruSet(previewCache, source, result);
  return result;
}

export function parseInline(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  for (const segment of text.split(INLINE_RE)) {
    if (!segment) continue;
    const math = MATH_RE.exec(segment);
    if (math && math[0] === segment) {
      parts.push({ kind: "math", index: Number(math[1]) });
    } else if (segment === "[…]") {
      parts.push({ kind: "blank" });
    } else if (segment.length > 2 && segment.startsWith("`") && segment.endsWith("`")) {
      parts.push({ kind: "code", text: restore(segment.slice(1, -1), true) });
    } else if (/^(\*\*|__)[^]+\1$/.test(segment) && segment.length > 4) {
      parts.push({ kind: "strong", text: segment.slice(2, -2) });
    } else if (/^~~[^]+~~$/.test(segment)) {
      parts.push({ kind: "strike", text: segment.slice(2, -2) });
    } else if (/^([*_])[^]+\1$/.test(segment) && segment.length > 2) {
      parts.push({ kind: "em", text: segment.slice(1, -1) });
    } else {
      const link = /^\[([^\]]+)\]\([^)\s]+\)$/.exec(segment);
      parts.push({ kind: "text", text: restore(link ? link[1] : segment) });
    }
  }
  return parts;
}
