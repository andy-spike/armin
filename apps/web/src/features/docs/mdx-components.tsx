/* oxlint-disable jsx-a11y/no-redundant-roles, jsx-a11y/no-interactive-element-to-noninteractive-role, jsx-a11y/no-noninteractive-tabindex */
import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useId,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { MDXComponents } from "mdx/types";
import { renderMath } from "@armin/core/math-render";
import "katex/dist/katex.min.css";
import { Tabs as BaseTabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { PLAN_LIMIT_ROWS } from "@/features/docs/docs";
import { CopyButton } from "./copy-button";

type WithChildren = ReactElement<{ children?: ReactNode }>;

function elementsOf(node: ReactNode) {
  return Children.toArray(node).filter((child): child is WithChildren => isValidElement(child));
}

function textOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((child) => {
      if (isValidElement(child)) return textOf((child as WithChildren).props.children);
      return typeof child === "string" || typeof child === "number" ? String(child) : "";
    })
    .join("");
}

function DocLink({ href = "", children, ...props }: ComponentProps<"a">) {
  if (href.startsWith("/") && !href.startsWith("//")) {
    const [to, hash] = href.split("#");
    return (
      <Link to={to} hash={hash} {...props}>
        {children}
      </Link>
    );
  }
  const external = /^https?:\/\//.test(href);
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer noopener" : undefined}
      {...props}
    >
      {children}
    </a>
  );
}

function HeadingLink({ id, children }: { id?: string; children: ReactNode }) {
  if (!id) return children;
  return (
    <a href={`#${id}`} className="docs-anchor">
      {children}
      <span aria-hidden>{"\u00a0#"}</span>
    </a>
  );
}

function H2({ id, children, ...props }: ComponentProps<"h2">) {
  return (
    <h2 id={id} {...props}>
      <HeadingLink id={id}>{children}</HeadingLink>
    </h2>
  );
}

function H3({ id, children, ...props }: ComponentProps<"h3">) {
  return (
    <h3 id={id} {...props}>
      <HeadingLink id={id}>{children}</HeadingLink>
    </h3>
  );
}

const TableLabels = createContext<string[]>([]);

function Table({ children, className }: { children?: ReactNode; className?: string }) {
  const [head] = elementsOf(children);
  const [row] = elementsOf(head?.props.children);
  const labels = elementsOf(row?.props.children).map((cell) => textOf(cell.props.children));
  return (
    <TableLabels.Provider value={labels}>
      <table role="table" className={className}>
        {children}
      </table>
    </TableLabels.Provider>
  );
}

function TableHead({ children }: { children?: ReactNode }) {
  return <thead role="rowgroup">{children}</thead>;
}

function TableBody({ children }: { children?: ReactNode }) {
  return <tbody role="rowgroup">{children}</tbody>;
}

function TableRow({ children }: { children?: ReactNode }) {
  const labels = useContext(TableLabels);
  return (
    <tr role="row">
      {elementsOf(children).map((cell, index) =>
        cloneElement(cell as ReactElement<{ "data-label"?: string }>, {
          "data-label": labels[index],
        }),
      )}
    </tr>
  );
}

function HeadCell({ children }: { children?: ReactNode }) {
  return (
    <th role="columnheader" scope="col">
      {children}
    </th>
  );
}

function Cell({ children, "data-label": label }: { children?: ReactNode; "data-label"?: string }) {
  return (
    <td role="cell">
      <span aria-hidden="true">{label}</span>
      <div>{children}</div>
    </td>
  );
}

function CodeBlock({ children }: { children?: ReactNode }) {
  return (
    <div className="docs-code">
      <pre tabIndex={0}>{children}</pre>
      <CopyButton
        className="site-button site-button-small site-button-quiet"
        text={textOf(children).trimEnd()}
        label="Copy code"
        idle="Copy"
        done="Copied"
        failed="Select it"
      />
    </div>
  );
}

function CardGrid({ children }: { children: ReactNode }) {
  return <div className="docs-cards">{children}</div>;
}

function Card({ title, href, children }: { title: string; href: string; children: ReactNode }) {
  return (
    <Link to={href} className="docs-card">
      <span className="docs-card-title">
        {title}
        <ArrowRight aria-hidden />
      </span>
      <div>{children}</div>
    </Link>
  );
}

function Steps({ children }: { children: ReactNode }) {
  return (
    <ol role="list" className="docs-steps">
      {children}
    </ol>
  );
}

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li>
      <h3>{title}</h3>
      <div className="docs-flow">{children}</div>
    </li>
  );
}

const ASIDE_TITLES = { note: "Note", tip: "Tip", caution: "Caution" };

function Aside({
  type = "note",
  title = ASIDE_TITLES[type],
  children,
}: {
  type?: "note" | "tip" | "caution";
  title?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <aside className="docs-aside" data-type={type} role="note" aria-labelledby={id}>
      <p id={id} className="docs-aside-title">
        {title}
      </p>
      <div className="docs-flow">{children}</div>
    </aside>
  );
}

function TabItem({ children }: { label: string; children: ReactNode }) {
  return <>{children}</>;
}

function Tabs({ children }: { children: ReactNode }) {
  const items = Children.toArray(children).filter(
    (child): child is ReactElement<{ label: string; children: ReactNode }> =>
      isValidElement(child) && typeof (child.props as { label?: unknown }).label === "string",
  );
  if (items.length === 0) return null;
  return (
    <BaseTabs defaultValue={items[0]!.props.label} className="site-tabs docs-tabs">
      <TabsList aria-label="Choose a way">
        {items.map((item) => (
          <TabsTab key={item.props.label} value={item.props.label}>
            {item.props.label}
          </TabsTab>
        ))}
      </TabsList>
      {items.map((item) => (
        <TabsPanel
          key={item.props.label}
          value={item.props.label}
          className="docs-flow"
          keepMounted
        >
          {item.props.children}
        </TabsPanel>
      ))}
    </BaseTabs>
  );
}

function PlanLimitsTable() {
  return (
    <Table className="docs-plans">
      <TableHead>
        <TableRow>
          <HeadCell>Limit</HeadCell>
          <HeadCell>Free</HeadCell>
          <HeadCell>Pro</HeadCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {PLAN_LIMIT_ROWS.map((row) => (
          <TableRow key={row.label}>
            <Cell>{row.label}</Cell>
            <Cell>{row.free}</Cell>
            <Cell>{row.pro}</Cell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function MathPreview({ tex, display = false }: { tex: string; display?: boolean }) {
  const result = renderMath(tex, display);
  if (result.error) return <code>{tex}</code>;
  return (
    <span
      className={display ? "math-display" : "math-inline"}
      dangerouslySetInnerHTML={{ __html: result.html }}
    />
  );
}

export const docsMdxComponents: MDXComponents = {
  a: DocLink,
  h2: H2,
  h3: H3,
  table: Table,
  thead: TableHead,
  tbody: TableBody,
  tr: TableRow,
  th: HeadCell,
  td: Cell,
  pre: CodeBlock,
  CardGrid,
  Card,
  Steps,
  Step,
  Aside,
  Tabs,
  TabItem,
  PlanLimitsTable,
  MathPreview,
};
