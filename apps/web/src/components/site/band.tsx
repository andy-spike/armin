import { useId, type ReactNode } from "react";
import { docsUrl } from "@/lib/docs-site";

export function Band({
  title,
  why,
  guide,
  children,
}: {
  title: string;
  why?: ReactNode;
  guide?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section className="site-band" aria-labelledby={id}>
      <div className="site-band-copy">
        <h2 id={id}>{title}</h2>
        {why}
        {guide}
      </div>
      <div className="site-demo">{children}</div>
    </section>
  );
}

export function GuideLink({ path, children }: { path: string; children: ReactNode }) {
  return (
    <a href={docsUrl(path)} className="site-link">
      {children}
    </a>
  );
}

export function Prompt({ children, act }: { children: ReactNode; act: ReactNode }) {
  return (
    <p className="site-prompt">
      {children} <strong>{act}</strong>
    </p>
  );
}
