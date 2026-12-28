import { Fragment, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArminMark, ArminWordmark } from "@/components/brand";
import { SelfHostedBadge } from "@/components/self-hosted-badge";
import { selfHosted } from "@/lib/self-host";
import { SOURCE_CODE_URL } from "@/lib/source-code";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";

function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

const current = { "aria-current": "page" } as const;

export function SitePage({
  children,
  className,
  signIn,
}: {
  children: ReactNode;
  className?: string;
  signIn?: boolean;
}) {
  return (
    <div className={cn("site", className)}>
      <div className="site-page">
        <header className="site-top">
          <Link to="/" className="site-logo">
            <ArminMark />
            <ArminWordmark />
          </Link>
          <SelfHostedBadge />
          <nav aria-label="Main">
            <Link to="/docs" activeProps={current} activeOptions={{ exact: false }}>
              Docs
            </Link>
            {!selfHosted && (
              <Link to="/pricing" activeProps={current}>
                Pricing
              </Link>
            )}
            <a href={SOURCE_CODE_URL} className="site-source">
              <GitHubMark />
              <span>GitHub</span>
            </a>
            {signIn && <Link to="/sign-in">Sign in</Link>}
          </nav>
          <ThemeToggle />
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <p>Armin, open source under the MIT license</p>
          <nav aria-label="Footer">
            <Link to="/docs" activeProps={current} activeOptions={{ exact: false }}>
              Docs
            </Link>
            <a href={SOURCE_CODE_URL}>GitHub</a>
            <a href={`${SOURCE_CODE_URL}/issues`}>Report an issue</a>
            <Link to="/privacy" activeProps={current}>
              Privacy
            </Link>
            <Link to="/terms" activeProps={current}>
              Terms
            </Link>
          </nav>
        </footer>
      </div>
    </div>
  );
}

export function Headline({
  id,
  children,
  promise,
}: {
  id?: string;
  children: ReactNode;
  promise?: string[];
}) {
  return (
    <h1 id={id} className="site-headline">
      {children}
      {promise && (
        <>
          {" "}
          <mark>
            {promise.map((part, index) => (
              <Fragment key={part}>
                {index > 0 && " "}
                <span>{part}</span>
              </Fragment>
            ))}
          </mark>
        </>
      )}
    </h1>
  );
}

export function SiteMessage({
  title,
  body,
  action,
  children,
}: {
  title: string;
  body?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <SitePage>
      <div className="site-message" aria-live="polite">
        <Headline>{title}</Headline>
        {body && <p>{body}</p>}
        {action && <div className="site-start">{action}</div>}
        {children}
      </div>
    </SitePage>
  );
}
