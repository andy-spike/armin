import { useEffect, useMemo, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { useNavigate } from "@tanstack/react-router";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useModalIsolation } from "@/keybindings/keybindings-provider";
import { searchDocs, type DocSearchResult } from "@/features/docs/docs";
import { isEditableTarget } from "@/lib/keybindings/editable";

export function useDocsSearchShortcut(onOpen: () => void) {
  const handler = useRef(onOpen);
  useEffect(() => {
    handler.current = onOpen;
  });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.altKey) return;
      const mod = event.metaKey || event.ctrlKey;
      const palette = mod && !event.shiftKey && event.key.toLowerCase() === "k";
      const slash = !mod && event.key === "/" && !isEditableTarget(event.target);
      if (!palette && !slash) return;
      event.preventDefault();
      handler.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}

function Matched({ text, query }: { text: string; query: string }) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return text;
  const pattern = terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  return text
    .split(new RegExp(`(${pattern})`, "gi"))
    .map((part, index) => (index % 2 === 1 ? <b key={index}>{part}</b> : part));
}

function SearchPanel({
  input,
  onClose,
}: {
  input: React.RefObject<HTMLInputElement | null>;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const results = useMemo(() => searchDocs(query), [query]);

  const choose = ({ page, heading }: DocSearchResult) => {
    onClose();
    void navigate({ to: page.path, hash: heading?.id }).then(() => {
      if (heading) document.getElementById(heading.id)?.scrollIntoView();
    });
  };

  return (
    <Command
      inline
      items={results}
      filter={null}
      value={query}
      onValueChange={(value, details) => {
        if (details.reason !== "item-press") setQuery(value);
      }}
      itemToStringValue={(result: DocSearchResult) => result.page.title}
      autoHighlight="always"
      keepHighlight
    >
      <CommandInput
        ref={input}
        aria-label="Search the docs"
        placeholder="Search the docs"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="go"
      />
      <CommandEmpty>Nothing matches “{query.trim()}”. Try fewer or shorter words.</CommandEmpty>
      <CommandList>
        {(result: DocSearchResult) => (
          <CommandItem key={result.page.path} value={result} onClick={() => choose(result)}>
            <span className="docs-search-title">
              {result.page.title}
              {result.heading && (
                <>
                  {" "}
                  <span aria-hidden>/</span> {result.heading.text}
                </>
              )}
            </span>
            <span className="docs-search-excerpt">
              <Matched text={result.excerpt} query={query} />
            </span>
          </CommandItem>
        )}
      </CommandList>
    </Command>
  );
}

export function DocsSearch({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  useModalIsolation(open);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="docs-search-backdrop" />
        <Dialog.Popup className="docs-search" initialFocus={input}>
          <Dialog.Title className="sr-only">Search the docs</Dialog.Title>
          <SearchPanel input={input} onClose={() => onOpenChange(false)} />
          <Dialog.Close className="docs-search-close">Close</Dialog.Close>
          <p className="docs-search-keys" aria-hidden>
            <span>
              <kbd>↑</kbd> <kbd>↓</kbd> to move
            </span>
            <span>
              <kbd>Enter</kbd> to open
            </span>
            <span>
              <kbd>Esc</kbd> to close
            </span>
          </p>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
