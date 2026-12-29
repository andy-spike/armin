import { useEffect, useState } from "react";
import type { DocHeading } from "@/features/docs/docs";

function useActiveHeading(headings: DocHeading[]) {
  const [active, setActive] = useState("");
  useEffect(() => {
    const passed = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) passed.add(target.id);
          else passed.delete(target.id);
        }
        const { scrollHeight } = document.documentElement;
        const atEnd = window.scrollY + window.innerHeight >= scrollHeight - 2;
        const target = window.location.hash.slice(1);
        const outOfReach =
          atEnd && !passed.has(target) && headings.some((heading) => heading.id === target);
        const last = headings.findLast((heading) => passed.has(heading.id));
        setActive(outOfReach ? target : (last?.id ?? ""));
      },
      { rootMargin: "100000px 0px -75% 0px" },
    );
    for (const heading of headings) {
      const element = document.getElementById(heading.id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [headings]);
  return [active, setActive] as const;
}

function TocList({
  headings,
  active,
  onSelect,
}: {
  headings: DocHeading[];
  active?: string;
  onSelect?: (id: string) => void;
}) {
  return (
    <ul>
      {headings.map((heading) => (
        <li key={heading.id} data-depth={heading.depth}>
          <a
            href={`#${heading.id}`}
            aria-current={heading.id === active ? "location" : undefined}
            onClick={() => onSelect?.(heading.id)}
          >
            {heading.text}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function DocsToc({ headings }: { headings: DocHeading[] }) {
  const [active, setActive] = useActiveHeading(headings);
  return (
    <nav className="docs-toc" aria-label="On this page">
      <p>On this page</p>
      <TocList headings={headings} active={active} onSelect={setActive} />
    </nav>
  );
}

export function DocsTocDisclosure({ headings }: { headings: DocHeading[] }) {
  return (
    <details className="docs-jump details-reveal">
      <summary>On this page</summary>
      <nav aria-label="On this page">
        <TocList headings={headings} />
      </nav>
    </details>
  );
}
