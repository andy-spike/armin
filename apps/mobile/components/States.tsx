import type { ReactNode } from "react";
import { style } from "one";
import { uiStyles } from "../lib/theme";
import { ArminMark } from "./Brand";
import { LoadingSpinner } from "./LoadingSpinner";

const stage = style({
  display: "flex",
  flexDirection: "column",
  flex: 1,
  alignItems: "center",
  justifyContent: "center",
  gap: 20,
  paddingBlock: 48,
  textAlign: "center",
});

const copy = style({
  display: "flex",
  flexDirection: "column",
  gap: 8,
  maxWidth: 320,
});

const actions = style({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "center",
  gap: 10,
  marginTop: 4,
});

export function LoadingState({ label }: { label: string }) {
  return (
    <div role="status" {...stage}>
      <LoadingSpinner />
      <p {...uiStyles.mutedText}>{label}</p>
    </div>
  );
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section {...stage}>
      <ArminMark size={48} />
      <div {...copy}>
        <h2 {...uiStyles.sectionHeading}>{title}</h2>
        {children ? <p {...uiStyles.mutedText}>{children}</p> : null}
      </div>
      {action ? <div {...actions}>{action}</div> : null}
    </section>
  );
}
