import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Menu, Search } from "lucide-react";
import { Headline, SitePage } from "@/features/site/site-page";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import type { DocPage } from "@/features/docs/docs";
import { CopyButton } from "./copy-button";
import { DocsNav } from "./docs-nav";
import { DocsSearch, useDocsSearchShortcut } from "./docs-search";
import { DocsToc, DocsTocDisclosure } from "./docs-toc";
import { docsMdxComponents } from "./mdx-components";

const exact = { exact: true } as const;
const COVER_PROMISE = ["Start with", "the basics."];

export function DocsPage({ doc }: { doc: DocPage }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const openSearch = () => {
    setMenuOpen(false);
    setSearchOpen(true);
  };
  useDocsSearchShortcut(openSearch);

  const Content = doc.Component;
  const cover = doc.slug === "";
  const hasToc = !cover && doc.headings.length >= 2;

  return (
    <SitePage signIn>
      <div className="docs" data-cover={cover || undefined}>
        <div className="docs-bar">
          <button type="button" aria-haspopup="dialog" onClick={() => setMenuOpen(true)}>
            <Menu aria-hidden />
            Menu
          </button>
          <button type="button" aria-haspopup="dialog" onClick={openSearch}>
            <Search aria-hidden />
            Search
          </button>
        </div>

        <div className="docs-side">
          <button
            type="button"
            className="docs-find"
            aria-haspopup="dialog"
            aria-keyshortcuts="/ Control+K Meta+K"
            onClick={openSearch}
          >
            <Search aria-hidden />
            Search
            <kbd aria-hidden>/</kbd>
          </button>
          <DocsNav path={doc.path} />
        </div>

        <article className="docs-article">
          <header className="docs-head">
            {cover ? (
              <Headline promise={COVER_PROMISE}>{doc.title}.</Headline>
            ) : (
              <Headline>{doc.title}</Headline>
            )}
            {doc.description && <p>{doc.description}</p>}
            <CopyButton
              key={doc.path}
              className="docs-copy-page"
              text={doc.markdown}
              label="Copy page as Markdown"
              idle="Copy page as Markdown"
              done="Copied as Markdown"
              failed="Couldn’t copy"
            />
          </header>
          {hasToc && <DocsTocDisclosure key={doc.path} headings={doc.headings} />}
          <div className="site-prose docs-prose">
            <Content components={docsMdxComponents} />
          </div>
          {!cover && (doc.prev || doc.next) && (
            <nav className="docs-pager" aria-label="Previous and next page">
              {doc.prev && (
                <Link to={doc.prev.path} rel="prev" activeOptions={exact}>
                  <ArrowLeft aria-hidden />
                  <span>
                    <span className="sr-only">Previous: </span>
                    {doc.prev.title}
                  </span>
                </Link>
              )}
              {doc.next && (
                <Link to={doc.next.path} rel="next" activeOptions={exact}>
                  <span>
                    <span className="sr-only">Next: </span>
                    {doc.next.title}
                  </span>
                  <ArrowRight aria-hidden />
                </Link>
              )}
            </nav>
          )}
        </article>

        {hasToc && <DocsToc headings={doc.headings} />}
      </div>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="docs-drawer">
          <SheetTitle>Docs</SheetTitle>
          <DocsNav path={doc.path} onNavigate={() => setMenuOpen(false)} />
        </SheetContent>
      </Sheet>
      <DocsSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </SitePage>
  );
}
