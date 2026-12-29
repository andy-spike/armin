const VOID_TAGS = new Set(["br", "img", "hr", "input", "meta", "link", "source", "wbr", "area"]);

export const SKIPPED_TAGS = new Set(["script", "style", "head", "title", "template", "noscript"]);

export const BLOCK_TAGS = new Set([
  "div",
  "p",
  "ul",
  "ol",
  "li",
  "table",
  "tr",
  "blockquote",
  "pre",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "section",
  "article",
  "header",
  "footer",
  "center",
  "dl",
  "dt",
  "dd",
  "figure",
  "figcaption",
]);

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  copy: "©",
  reg: "®",
  trade: "™",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  laquo: "«",
  raquo: "»",
  bull: "•",
  middot: "·",
  deg: "°",
  plusmn: "±",
  times: "×",
  divide: "÷",
  larr: "←",
  rarr: "→",
  uarr: "↑",
  darr: "↓",
  euro: "€",
  pound: "£",
  yen: "¥",
  cent: "¢",
  sect: "§",
  para: "¶",
  iexcl: "¡",
  iquest: "¿",
};

export function decodeEntities(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (match, body: string) => {
    if (body[0] === "#") {
      const code =
        body[1].toLowerCase() === "x" ? parseInt(body.slice(2), 16) : Number(body.slice(1));
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return match;
      return String.fromCodePoint(code);
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

export type HtmlNode = HtmlElement | { text: string };
export type HtmlElement = {
  tag: string;
  attrs: Record<string, string>;
  children: HtmlNode[];
};

const TOKEN_RE =
  /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<!(?:doctype)[^>]*>|<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|[^<]+|</gi;
const ATTR_RE = /([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;

function parseAttrs(source: string) {
  const attrs: Record<string, string> = {};
  for (const match of source.matchAll(ATTR_RE)) {
    attrs[match[1].toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? "");
  }
  return attrs;
}

const IMPLICIT_CLOSE: Record<string, string[]> = {
  li: ["li"],
  p: ["p"],
  tr: ["tr", "td", "th"],
  td: ["td", "th"],
  th: ["td", "th"],
  dt: ["dt", "dd"],
  dd: ["dt", "dd"],
};
const IMPLICIT_CLOSE_BARRIERS = new Set(["ul", "ol", "table", "dl", "blockquote", "div"]);

export function parseHtml(html: string) {
  const root: HtmlElement = { tag: "#root", attrs: {}, children: [] };
  const stack: HtmlElement[] = [root];
  const top = () => stack[stack.length - 1];

  const closeImplicit = (tag: string) => {
    const closes = IMPLICIT_CLOSE[tag];
    if (!closes) return;
    for (let i = stack.length - 1; i > 0; i--) {
      if (IMPLICIT_CLOSE_BARRIERS.has(stack[i].tag)) return;
      if (closes.includes(stack[i].tag)) {
        stack.length = i;
        return;
      }
    }
  };

  TOKEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TOKEN_RE.exec(html)) !== null) {
    const [token, closing, rawTag, rawAttrs] = match;
    if (rawTag === undefined) {
      if (token.startsWith("<!")) continue;
      top().children.push({ text: token });
      continue;
    }
    const tag = rawTag.toLowerCase();
    if (closing) {
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }
    closeImplicit(tag);
    const element: HtmlElement = { tag, attrs: parseAttrs(rawAttrs ?? ""), children: [] };
    top().children.push(element);
    if (VOID_TAGS.has(tag) || /\/\s*$/.test(rawAttrs ?? "")) continue;
    if (tag === "script" || tag === "style") {
      const end = html.slice(TOKEN_RE.lastIndex).search(new RegExp(`</${tag}\\s*>`, "i"));
      if (end === -1) {
        TOKEN_RE.lastIndex = html.length;
      } else {
        const closeLength = html.slice(TOKEN_RE.lastIndex + end).indexOf(">") + 1;
        TOKEN_RE.lastIndex += end + closeLength;
      }
      continue;
    }
    stack.push(element);
  }
  return root;
}

export function textOf(nodes: HtmlNode[]): string {
  return nodes
    .map((node) => ("text" in node ? decodeEntities(node.text) : textOf(node.children)))
    .join("");
}
