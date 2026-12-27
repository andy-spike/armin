export type MathNode = {
  tag: string;
  attributes: Record<string, string>;
  children: MathNode[];
  text: string;
};

type RenderMathFn = (tex: string, display: boolean) => { html: string; error: string | null };

let renderMathFn: RenderMathFn | null = null;
let loadPromise: Promise<void> | null = null;

export function isMathReady() {
  return renderMathFn !== null;
}

export function ensureMathReady() {
  if (renderMathFn) return Promise.resolve();
  if (!loadPromise) {
    loadPromise = import("@armin/core/math-render").then((mod) => {
      renderMathFn = mod.renderMath;
    });
  }
  return loadPromise;
}

const ENTITIES: Record<string, string> = { lt: "<", gt: ">", amp: "&", quot: '"', nbsp: "\u00a0" };

function decode(text: string) {
  return text.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (entity, hex, decimal, name) => {
    if (hex) return String.fromCodePoint(Number.parseInt(hex, 16));
    if (decimal) return String.fromCodePoint(Number(decimal));
    return ENTITIES[name] ?? entity;
  });
}

function parseMathml(source: string) {
  const root: MathNode = { tag: "root", attributes: {}, children: [], text: "" };
  const stack = [root];
  const tokens = /<(\/?)([a-z]+)([^>]*?)(\/?)>|([^<]+)/g;
  let match = tokens.exec(source);
  while (match) {
    const parent = stack[stack.length - 1];
    if (match[5] !== undefined) {
      parent.text += decode(match[5]);
    } else if (match[1]) {
      if (stack.length > 1) stack.pop();
    } else {
      const attributes: Record<string, string> = {};
      for (const [, name, value] of match[3].matchAll(/([a-z]+)="([^"]*)"/g)) {
        attributes[name] = decode(value);
      }
      const node: MathNode = { tag: match[2], attributes, children: [], text: "" };
      parent.children.push(node);
      if (!match[4]) stack.push(node);
    }
    match = tokens.exec(source);
  }
  return root;
}

const MAX_MATH_CACHE = 250;
const mathCache = new Map<string, MathNode | null>();

export function mathTree(tex: string, display: boolean) {
  const cacheKey = `${display ? "D" : "I"}:${tex}`;
  if (mathCache.has(cacheKey)) return mathCache.get(cacheKey) ?? null;
  if (!renderMathFn) return null;
  const { html, error } = renderMathFn(tex, display);
  if (error) {
    mathCache.set(cacheKey, null);
    return null;
  }
  const start = html.indexOf("<math");
  const end = html.indexOf("</math>");
  if (start === -1 || end === -1) {
    mathCache.set(cacheKey, null);
    return null;
  }
  const semantics = parseMathml(html.slice(start, end + 7)).children[0]?.children[0];
  const tree = semantics?.children[0] ?? null;
  mathCache.set(cacheKey, tree);
  while (mathCache.size > MAX_MATH_CACHE) {
    const oldest = mathCache.keys().next().value;
    if (oldest === undefined) break;
    mathCache.delete(oldest);
  }
  return tree;
}
