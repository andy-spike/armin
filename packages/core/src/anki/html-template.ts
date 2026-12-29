import { ANKI_MEDIA_PREFIX } from "./types";
import { decodeEntities, parseHtml, textOf, type HtmlElement, type HtmlNode } from "./html-parse";

const SUPPORTED_IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "gif", "webp", "bmp", "avif"]);
const SUPPORTED_AUDIO_EXTENSIONS = new Set([
  "mp3",
  "ogg",
  "oga",
  "opus",
  "m4a",
  "wav",
  "flac",
  "aac",
]);
const VIDEO_EXTENSIONS = new Set([
  "mp4",
  "m4v",
  "webm",
  "mkv",
  "mov",
  "avi",
  "ogv",
  "flv",
  "mpg",
  "mpeg",
  "wmv",
  "3gp",
]);

export const AUDIO_TAG = "armin-audio";

function fileExtension(name: string) {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
}

function encodeMediaName(name: string) {
  return encodeURIComponent(name).replace(/[()]/g, (ch) => (ch === "(" ? "%28" : "%29"));
}

export type ImageCheck =
  | { ok: true; name: string; placeholder: string }
  | { ok: false; reason: "missing_media" | "unsupported_image_removed" };

export function decodeMediaName(encoded: string) {
  try {
    return decodeURIComponent(encoded);
  } catch {
    return encoded;
  }
}

function packageFile(rawSrc: string) {
  if (/^(?:https?:|data:|\/\/)/i.test(rawSrc.trim())) return null;
  const name = decodeMediaName(rawSrc.trim());
  return { name, ext: fileExtension(name) };
}

export function isTemplateAsset(rawSrc: string) {
  const name = packageFile(rawSrc)?.name.split(/[\\/]/).pop() ?? "";
  return name.startsWith("_");
}

export function isSupportedAudioName(name: string) {
  return SUPPORTED_AUDIO_EXTENSIONS.has(fileExtension(name));
}

export function inspectImage(
  rawSrc: string,
  mediaNames: ReadonlySet<string>,
  svg = false,
): ImageCheck {
  const file = packageFile(rawSrc);
  if (!file) return { ok: false, reason: "missing_media" };
  const { name, ext } = file;
  if (!SUPPORTED_IMAGE_EXTENSIONS.has(ext) && !(svg && ext === "svg")) {
    return { ok: false, reason: "unsupported_image_removed" };
  }
  if (!mediaNames.has(name)) return { ok: false, reason: "missing_media" };
  return { ok: true, name, placeholder: `${ANKI_MEDIA_PREFIX}${encodeMediaName(name)}` };
}

export type AudioCheck =
  | { ok: true; name: string; placeholder: string }
  | { ok: false; reason: "missing_media" | "audio_removed" | "video_removed" };

export function inspectAudio(rawSrc: string, mediaNames: ReadonlySet<string>): AudioCheck {
  const file = packageFile(rawSrc);
  if (!file) return { ok: false, reason: "missing_media" };
  const { name, ext } = file;
  if (VIDEO_EXTENSIONS.has(ext)) return { ok: false, reason: "video_removed" };
  if (!SUPPORTED_AUDIO_EXTENSIONS.has(ext)) return { ok: false, reason: "audio_removed" };
  if (!mediaNames.has(name)) return { ok: false, reason: "missing_media" };
  return { ok: true, name, placeholder: `${ANKI_MEDIA_PREFIX}${encodeMediaName(name)}` };
}

function inlineHidden(el: HtmlElement) {
  return /(?:^|;)\s*display\s*:\s*none\b/i.test(el.attrs.style ?? "");
}

function unhide(el: HtmlElement) {
  const attrs = { ...el.attrs };
  const style = (attrs.style ?? "")
    .replace(/(?:^|;)\s*display\s*:\s*none\b[^;]*/gi, "")
    .replace(/^\s*;\s*/, "")
    .trim();
  if (style) attrs.style = style;
  else delete attrs.style;
  return { ...el, attrs };
}

function isChromeAnchor(el: HtmlElement) {
  const href = (el.attrs.href ?? "").trim().toLowerCase();
  return (
    href === "" ||
    href.startsWith("#") ||
    href.startsWith("javascript:") ||
    el.attrs.onclick !== undefined
  );
}

function imageSources(nodes: HtmlNode[], out: string[] = []) {
  for (const node of nodes) {
    if (!("tag" in node)) continue;
    if (node.tag === "img" && node.attrs.src) out.push(node.attrs.src.trim());
    imageSources(node.children, out);
  }
  return out;
}

type FieldContent = { text: string; sources: string[] };

export function fieldContents(fields: readonly string[]): FieldContent[] {
  return fields.filter(Boolean).map((field) => {
    const children = parseHtml(field).children;
    return { text: textOf(children).replace(/\s+/g, ""), sources: imageSources(children) };
  });
}

function containsFieldContent(el: HtmlElement, fields: readonly FieldContent[]) {
  const text = textOf(el.children).replace(/\s+/g, "");
  const sources = imageSources(el.children);
  return fields.some(
    (field) =>
      (text && field.text && text.includes(field.text)) ||
      field.sources.some((src) => sources.includes(src)),
  );
}

function hintBlock(el: HtmlElement) {
  const button = el.children.find(
    (child): child is HtmlElement => "tag" in child && child.tag === "button",
  );
  const hintAnchor = el.children.find(
    (child): child is HtmlElement =>
      "tag" in child && child.tag === "a" && /(?:^|\s)hint(?:\s|$)/.test(child.attrs.class ?? ""),
  );
  const hidden = el.children.filter(
    (child): child is HtmlElement => "tag" in child && inlineHidden(child),
  );
  if (hidden.length === 0 || (!button && !hintAnchor)) return null;
  const label = [
    button ? textOf(button.children) : "",
    el.attrs["data-name"],
    button?.attrs["aria-label"],
    button?.attrs.title,
    hintAnchor?.attrs["aria-label"],
  ]
    .map((text) => text?.replace(/\s+/g, " ").trim())
    .find(Boolean);
  return { label: label ?? "", hidden };
}

function hasVisibleContent(nodes: HtmlNode[]) {
  for (const node of nodes) {
    if ("text" in node) {
      if (decodeEntities(node.text).trim()) return true;
      continue;
    }
    if (node.tag === "img") {
      if (node.attrs.src && !isTemplateAsset(node.attrs.src)) return true;
      continue;
    }
    if (node.tag === "audio" || node.tag === "video" || node.tag === AUDIO_TAG) return true;
    if (hasVisibleContent(node.children)) return true;
  }
  return false;
}

export function cleanTemplateNodes(nodes: HtmlNode[], fields: readonly FieldContent[]): HtmlNode[] {
  const out: HtmlNode[] = [];
  for (const node of nodes) {
    if ("text" in node) {
      out.push(node);
      continue;
    }
    if (node.tag === "button") continue;
    if (node.tag === "a" && isChromeAnchor(node)) {
      if (containsFieldContent(node, fields))
        out.push(...cleanTemplateNodes(node.children, fields));
      continue;
    }
    const hint = hintBlock(node);
    if (hint) {
      const contents = hint.hidden
        .map((hidden) =>
          unhide({ ...hidden, children: cleanTemplateNodes(hidden.children, fields) }),
        )
        .filter((hidden) => hasVisibleContent(hidden.children));
      if (contents.length === 0) continue;
      if (hint.label) out.push({ tag: "h3", attrs: {}, children: [{ text: hint.label }] });
      out.push(...contents);
      continue;
    }
    const el = { ...node, children: cleanTemplateNodes(node.children, fields) };
    if (inlineHidden(el)) {
      if (!containsFieldContent(el, fields)) continue;
      out.push(unhide(el));
      continue;
    }
    out.push(el);
  }
  return out;
}
