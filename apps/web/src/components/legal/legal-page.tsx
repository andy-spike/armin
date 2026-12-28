/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role */
import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  type ReactElement,
} from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Link } from "@tanstack/react-router";
import { Band } from "@/components/site/band";
import { Headline, SitePage } from "@/components/site/site-page";

const TableLabels = createContext<string[]>([]);

type TextNode = { value?: string; children?: TextNode[] };
function nodeText(node: TextNode): string {
  return node.value ?? node.children?.map(nodeText).join("") ?? "";
}

const components: Components = {
  a: ({ href = "", children }) =>
    href.startsWith("/") && !href.startsWith("//") && href !== "/" ? (
      <Link to={href}>{children}</Link>
    ) : (
      <a href={href}>{children}</a>
    ),
  table: ({ children, node }) => {
    const head = node?.children.find(
      (child) => child.type === "element" && child.tagName === "thead",
    );
    const row =
      head?.type === "element"
        ? head.children.find((child) => child.type === "element")
        : undefined;
    const labels =
      row?.type === "element"
        ? row.children.filter((child) => child.type === "element").map(nodeText)
        : [];
    return (
      <TableLabels.Provider value={labels}>
        <table role="table">{children}</table>
      </TableLabels.Provider>
    );
  },
  thead: ({ children }) => <thead role="rowgroup">{children}</thead>,
  tbody: ({ children }) => <tbody role="rowgroup">{children}</tbody>,
  tr: function TableRow({ children }) {
    const labels = useContext(TableLabels);
    return (
      <tr role="row">
        {Children.toArray(children)
          .filter(isValidElement)
          .map((child, index) =>
            cloneElement(child as ReactElement<{ "data-label"?: string }>, {
              "data-label": labels[index],
            }),
          )}
      </tr>
    );
  },
  th: ({ children }) => (
    <th role="columnheader" scope="col">
      {children}
    </th>
  ),
  td: ({ children, ...props }) => (
    <td role="cell">
      <span aria-hidden="true">{(props as { "data-label"?: string })["data-label"]}</span>
      <div>{children}</div>
    </td>
  ),
};

function Prose({ children }: { children: string }) {
  return (
    <div className="site-prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}

function splitHeading(part: string, marker: string) {
  const [first = "", ...rest] = part.trim().split("\n");
  return { title: first.slice(marker.length).trim(), body: rest.join("\n") };
}

export function LegalPage({ source }: { source: string }) {
  const [opening = "", ...parts] = source.split(/\n(?=## )/);
  const { title, body } = splitHeading(opening, "# ");
  return (
    <SitePage signIn>
      <article>
        <div className="site-opening">
          <Headline>{title}</Headline>
          <Prose>{body}</Prose>
        </div>
        {parts.map((part) => {
          const section = splitHeading(part, "## ");
          return (
            <Band key={section.title} title={section.title}>
              <Prose>{section.body}</Prose>
            </Band>
          );
        })}
      </article>
    </SitePage>
  );
}
