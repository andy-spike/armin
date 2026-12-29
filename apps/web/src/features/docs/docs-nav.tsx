import { useId } from "react";
import { Link } from "@tanstack/react-router";
import { DOCS_NAV } from "@/features/docs/docs";

const exact = { exact: true } as const;

export function DocsNav({ path, onNavigate }: { path: string; onNavigate?: () => void }) {
  const id = useId();
  const current = (itemPath: string) => (itemPath === path ? "page" : undefined);
  return (
    <nav className="docs-nav" aria-label="Documentation">
      {DOCS_NAV.map((group) => (
        <div key={group.id} className="docs-nav-group">
          <p id={`${id}-${group.id}`}>
            {group.href ? (
              <Link
                to={group.href}
                activeOptions={exact}
                aria-current={current(group.href)}
                onClick={onNavigate}
              >
                <span>{group.label}</span>
              </Link>
            ) : (
              group.label
            )}
          </p>
          <ul aria-labelledby={`${id}-${group.id}`}>
            {group.items.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  activeOptions={exact}
                  aria-current={current(item.path)}
                  onClick={onNavigate}
                >
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
