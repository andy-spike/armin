import { useEffect, useMemo, useState, type ReactNode } from "react";
import { style } from "one";
import { ensureMathReady, isMathReady, mathTree, type MathNode } from "../lib/mathml";
import { tokens } from "../lib/theme";

const inlineMath = style({
  fontFamily: tokens.fontMath,
  fontSize: "1.08em",
  fontWeight: 400,
  whiteSpace: "nowrap",
});

const displayMath = style({
  display: "block",
  width: "100%",
  paddingBlock: 6,
  overflowX: "auto",
  textAlign: "center",
  fontFamily: tokens.fontMath,
  fontSize: "1.15em",
  fontWeight: 400,
  lineHeight: 1.5,
  whiteSpace: "nowrap",
});

const rawMath = style({
  fontFamily: tokens.fontMono,
  fontSize: "0.88em",
  overflowWrap: "anywhere",
});

const stacked = style({
  display: "inline-flex",
  flexDirection: "column",
  alignItems: "center",
  verticalAlign: "middle",
  lineHeight: 1.25,
});

const scriptStack = style({
  display: "inline-flex",
  flexDirection: "column",
  alignItems: "flex-start",
  verticalAlign: "middle",
  fontSize: "0.7em",
  lineHeight: 1.2,
});

const superscript = style({ fontSize: "0.7em", lineHeight: 1, verticalAlign: "super" });
const subscript = style({ fontSize: "0.7em", lineHeight: 1, verticalAlign: "sub" });
const limit = style({ fontSize: "0.65em", lineHeight: 1.25 });

const numerator = style({
  paddingInline: 4,
  paddingBottom: 1,
  borderBottomWidth: 1,
  borderBottomStyle: "solid",
  borderBottomColor: "currentColor",
});

const radicand = style({
  paddingInlineStart: 2,
  paddingInlineEnd: 2,
  borderTopWidth: 1,
  borderTopStyle: "solid",
  borderTopColor: "currentColor",
});

const matrix = style({
  display: "inline-grid",
  columnGap: 14,
  rowGap: 2,
  verticalAlign: "middle",
  justifyItems: "center",
  alignItems: "center",
  lineHeight: 1.35,
});

const DOUBLE_STRUCK: Record<string, string> = {
  C: "ℂ",
  H: "ℍ",
  N: "ℕ",
  P: "ℙ",
  Q: "ℚ",
  R: "ℝ",
  Z: "ℤ",
};

const TALL_TAGS = new Set(["mtable", "mfrac", "munderover"]);

function height(node: MathNode): number {
  if (node.tag === "mtable") return Math.max(1.4, node.children.length * 1.25);
  if (node.tag === "mfrac") return 2;
  if (TALL_TAGS.has(node.tag)) return 1.6;
  return Math.max(1, ...node.children.map(height));
}

function isOperator(node: MathNode | undefined) {
  if (!node || node.tag !== "mo") return false;
  return !/^[)\]}|‖⟩⌋⌉!′]$/.test(node.text);
}

function operator(node: MathNode, siblings: MathNode[], index: number, key: string) {
  const text = node.text;
  if (/^[\u2061-\u2064]$/.test(text)) return null;
  const grows = node.attributes.fence === "true" || /^[()[\]{}|‖⟨⟩]$/.test(text);
  if (grows) {
    const scale = node.attributes.stretchy === "false" ? 1 : Math.max(1, ...siblings.map(height));
    return (
      <span
        key={key}
        style={
          scale > 1
            ? {
                display: "inline-block",
                verticalAlign: "middle",
                transform: `scaleY(${scale})`,
                lineHeight: 1,
              }
            : undefined
        }
      >
        {text}
      </span>
    );
  }
  if (node.attributes.separator === "true" || text === "," || text === ";") {
    return (
      <span key={key} style={{ marginInlineEnd: "0.2em" }}>
        {text}
      </span>
    );
  }
  if (/^[∑∏∫∮⋃⋂⨁∐]$/.test(text)) {
    return (
      <span key={key} style={{ fontSize: "1.45em", lineHeight: 1, marginInline: "0.06em" }}>
        {text}
      </span>
    );
  }
  const unary = index === 0 || isOperator(siblings[index - 1]);
  const tight = unary || index === siblings.length - 1 || /^[′!./]$/.test(text);
  return (
    <span key={key} style={tight ? undefined : { marginInline: "0.24em" }}>
      {text}
    </span>
  );
}

function row(nodes: MathNode[], key: string) {
  return nodes.map((node, index) => renderNode(node, `${key}.${index}`, nodes, index));
}

function renderNode(
  node: MathNode,
  key: string,
  siblings: MathNode[] = [node],
  index = 0,
): ReactNode {
  const child = (position: number) => {
    const target = node.children[position];
    return target ? renderNode(target, `${key}.${position}`) : null;
  };
  switch (node.tag) {
    case "mo":
      return operator(node, siblings, index, key);
    case "mi": {
      const variant = node.attributes.mathvariant;
      const upright =
        [...node.text].length > 1 || (variant !== undefined && !variant.includes("italic"));
      const bold = variant?.startsWith("bold") ?? false;
      const text =
        variant === "double-struck" ? (DOUBLE_STRUCK[node.text] ?? node.text) : node.text;
      const next = siblings[index + 1];
      const named = [...node.text].length > 1 && next && next.tag !== "mo";
      return (
        <span
          key={key}
          style={{
            fontStyle: upright ? "normal" : "italic",
            fontWeight: bold ? 700 : 400,
            marginInlineEnd: named || next?.text === "\u2061" ? "0.18em" : 0,
          }}
        >
          {text}
        </span>
      );
    }
    case "mn":
    case "mtext":
      return <span key={key}>{node.text}</span>;
    case "mspace": {
      const width = Number.parseFloat(node.attributes.width ?? "0");
      return (
        <span key={key} style={{ display: "inline-block", width: `${Math.max(0, width)}em` }} />
      );
    }
    case "msup":
      return (
        <span key={key}>
          {child(0)}
          <span {...superscript}>{child(1)}</span>
        </span>
      );
    case "msub":
      return (
        <span key={key}>
          {child(0)}
          <span {...subscript}>{child(1)}</span>
        </span>
      );
    case "msubsup":
      return (
        <span key={key}>
          {child(0)}
          <span {...scriptStack}>
            <span>{child(2)}</span>
            <span>{child(1)}</span>
          </span>
        </span>
      );
    case "munderover":
      return (
        <span key={key} {...stacked} style={{ marginInline: "0.12em" }}>
          <span {...limit}>{child(2)}</span>
          <span style={{ lineHeight: 1 }}>{child(0)}</span>
          <span {...limit}>{child(1)}</span>
        </span>
      );
    case "munder":
      return (
        <span key={key} {...stacked} style={{ marginInline: "0.12em" }}>
          <span style={{ lineHeight: 1 }}>{child(0)}</span>
          <span {...limit}>{child(1)}</span>
        </span>
      );
    case "mover":
      return (
        <span key={key} {...stacked}>
          <span style={{ fontSize: "0.7em", lineHeight: 0.6 }}>{child(1)}</span>
          <span style={{ lineHeight: 1.1 }}>{child(0)}</span>
        </span>
      );
    case "mfrac": {
      const bare = Number.parseFloat(node.attributes.linethickness ?? "1") === 0;
      return (
        <span key={key} {...stacked} style={{ fontSize: "0.92em", marginInline: 2 }}>
          <span {...(bare ? {} : numerator)}>{child(0)}</span>
          <span style={{ paddingInline: 4, paddingTop: 1 }}>{child(1)}</span>
        </span>
      );
    }
    case "msqrt":
    case "mroot":
      return (
        <span key={key}>
          {node.tag === "mroot" ? <span {...superscript}>{child(1)}</span> : null}
          <span>√</span>
          <span {...radicand}>
            {node.tag === "mroot" ? child(0) : row(node.children, `${key}.r`)}
          </span>
        </span>
      );
    case "mtable": {
      const columns = Math.max(1, ...node.children.map((line) => line.children.length));
      return (
        <span
          key={key}
          {...matrix}
          style={{ gridTemplateColumns: `repeat(${columns}, auto)`, marginInline: 4 }}
        >
          {node.children.flatMap((line, lineIndex) =>
            Array.from({ length: columns }, (_, column) => (
              <span key={`${key}.${lineIndex}.${column}`}>
                {line.children[column]
                  ? renderNode(line.children[column], `${key}.${lineIndex}.${column}`)
                  : null}
              </span>
            )),
          )}
        </span>
      );
    }
    case "mphantom":
      return (
        <span key={key} style={{ opacity: 0 }}>
          {row(node.children, key)}
        </span>
      );
    case "annotation":
      return null;
    default:
      return <span key={key}>{row(node.children, key)}</span>;
  }
}

function linearMath(node: MathNode, key: string): ReactNode {
  const child = (position: number) => {
    const target = node.children[position];
    return target ? linearMath(target, `${key}.${position}`) : null;
  };
  const group = (position: number) => {
    const target = node.children[position];
    const wide = target?.tag === "mrow" && target.children.length > 1;
    return (
      <>
        {wide ? "(" : null}
        {child(position)}
        {wide ? ")" : null}
      </>
    );
  };
  switch (node.tag) {
    case "mspace":
      return " ";
    case "mfrac":
      return (
        <span key={key}>
          {group(0)}/{group(1)}
        </span>
      );
    case "msup":
    case "msub":
    case "munder":
      return (
        <span key={key}>
          {child(0)}
          <span {...(node.tag === "msup" ? superscript : subscript)}>{child(1)}</span>
        </span>
      );
    case "msubsup":
    case "munderover":
      return (
        <span key={key}>
          {child(0)}
          <span {...subscript}>{child(1)}</span>
          <span {...superscript}>{child(2)}</span>
        </span>
      );
    case "msqrt":
      return (
        <span key={key}>
          √({node.children.map((target, index) => linearMath(target, `${key}.${index}`))})
        </span>
      );
    case "mtable":
      return (
        <span key={key}>
          {node.children.map((line, lineIndex) => (
            <span key={`${key}.${lineIndex}`}>
              {lineIndex > 0 ? "; " : null}
              {line.children.map((cell, column) => (
                <span key={`${key}.${lineIndex}.${column}`}>
                  {column > 0 ? " " : null}
                  {linearMath(cell, `${key}.${lineIndex}.${column}`)}
                </span>
              ))}
            </span>
          ))}
        </span>
      );
    case "annotation":
    case "mphantom":
      return null;
    case "mi":
    case "mn":
    case "mtext":
      return renderNode(node, key);
    default:
      if (node.children.length === 0) return renderNode(node, key);
      return (
        <span key={key}>
          {node.children.map((target, index) => {
            const targetKey = `${key}.${index}`;
            if (target.tag === "mo") {
              return operator(
                { ...target, attributes: { ...target.attributes, stretchy: "false" } },
                node.children,
                index,
                targetKey,
              );
            }
            return target.tag === "mi"
              ? renderNode(target, targetKey, node.children, index)
              : linearMath(target, targetKey);
          })}
        </span>
      );
  }
}

export function MathText({
  tex,
  display = false,
  linear = false,
}: {
  tex: string;
  display?: boolean;
  linear?: boolean;
}) {
  const [ready, setReady] = useState(isMathReady);

  useEffect(() => {
    if (ready) return;
    let active = true;
    void ensureMathReady().then(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
    };
  }, [ready]);

  const tree = useMemo(() => (ready ? mathTree(tex, display) : null), [ready, tex, display]);
  if (!tree) {
    return <code {...rawMath}>{tex}</code>;
  }
  return (
    <span role="math" aria-label={tex} {...(display ? displayMath : inlineMath)}>
      {linear ? linearMath(tree, "m") : renderNode(tree, "m")}
    </span>
  );
}
