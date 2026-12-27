import { startTransition, useCallback, useEffect, useState } from "react";
import { style } from "one";
import { Dialog, VirtualList } from "one/ui";
import { usePaginatedQuery, useQuery } from "convex/react";
import { api } from "@armin/backend/api";
import { Button, buttonStyle } from "../../components/Button";
import {
  FlashcardDetailDialog,
  FlashcardRow,
  type FlashcardItem,
} from "../../components/FlashcardList";
import { SearchIcon, SlidersIcon, XIcon } from "../../components/Icons";
import { StateFilterRow, type StateFilterOption } from "../../components/StateFilterRow";
import { EmptyState, LoadingState } from "../../components/States";
import { useSessionUserId } from "../../lib/auth-client";
import { hapticSelect } from "../../lib/haptics";
import { readCached, writeCached } from "../../lib/local-cache";
import { tokens, uiStyles } from "../../lib/theme";

const PAGE_SIZE = 30;
const SEARCH_DEBOUNCE_MS = 220;

const STATE_FILTERS: readonly StateFilterOption[] = [
  { value: undefined, label: "All" },
  { value: 0, label: "New" },
  { value: 1, label: "Learning" },
  { value: 2, label: "Review" },
  { value: 3, label: "Relearning" },
];

const SORT_OPTIONS = [
  { value: "created-new", label: "Newest" },
  { value: "created-old", label: "Oldest" },
  { value: "due-asc", label: "Due soonest" },
  { value: "front-asc", label: "Front A–Z" },
] as const;

type SortValue = (typeof SORT_OPTIONS)[number]["value"];

const browseMain = style({
  overflowY: { default: "hidden", web: "visible" },
});

const browseShell = style({
  display: "flex",
  flexDirection: "column",
  flex: 1,
  minHeight: 0,
  width: "100%",
  maxWidth: 640,
  marginInline: "auto",
  paddingInline: 20,
  paddingTop: 20,
});

const searchBox = style({ position: "relative", marginTop: 12 });

const searchIcon = style({
  position: "absolute",
  top: 0,
  bottom: 0,
  left: 14,
  display: "flex",
  alignItems: "center",
  color: tokens.muted,
  pointerEvents: "none",
});

const clearButton = style({
  position: "absolute",
  top: 0,
  right: 0,
  bottom: 0,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: 46,
  padding: 0,
  borderWidth: 0,
  borderRadius: 8,
  backgroundColor: "transparent",
  color: tokens.muted,
});

const searchInput = style({
  appearance: "none",
  paddingInlineStart: 42,
  paddingInlineEnd: 46,
});

const listHost = style({
  flex: 1,
  minHeight: 0,
  borderTopWidth: 1,
  borderTopStyle: "solid",
  borderTopColor: tokens.ui2,
});

const filterBadge = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  minWidth: 18,
  height: 18,
  paddingInline: 5,
  borderRadius: 999,
  backgroundColor: tokens.accent,
  color: tokens.onAccent,
  fontSize: 11,
  fontWeight: 700,
});

const sheetBody = style({
  display: "flex",
  flexDirection: "column",
  gap: 18,
  maxHeight: "62vh",
  overflowX: "hidden",
  overflowY: "auto",
});

const chipGrid = style({
  display: "flex",
  flexWrap: "wrap",
  gap: 8,
});

const chip = style({
  display: "inline-flex",
  alignItems: "center",
  minHeight: 36,
  paddingInline: 12,
  borderRadius: 999,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: tokens.ui3,
  backgroundColor: tokens.paper,
  color: tokens.muted,
  fontSize: 14,
  fontWeight: 500,
});

const chipSelected = style({
  borderColor: tokens.accent,
  backgroundColor: tokens.accentTint,
  color: tokens.accentDeep,
});

export default function BrowseTabScreen() {
  const userId = useSessionUserId() ?? "";
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [stateFilter, setStateFilter] = useState<number | undefined>(undefined);
  const [sort, setSort] = useState<SortValue>("created-new");
  const [deckFilter, setDeckFilter] = useState<string | undefined>(undefined);
  const [tagFilter, setTagFilter] = useState<string | undefined>(undefined);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selected, setSelected] = useState<FlashcardItem | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const deckNames = useQuery(api.decks.listNames, filtersOpen ? {} : "skip");
  const allTags = useQuery(api.flashcards.listTags, filtersOpen ? {} : "skip");

  useEffect(() => {
    const trimmed = search.trim();
    const timer = setTimeout(
      () => {
        startTransition(() => setDebouncedSearch(trimmed));
      },
      trimmed ? SEARCH_DEBOUNCE_MS : 0,
    );
    return () => clearTimeout(timer);
  }, [search]);

  const { results, status, loadMore } = usePaginatedQuery(
    api.flashcards.browsePage,
    {
      sort,
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      ...(stateFilter !== undefined ? { state: stateFilter } : {}),
      ...(deckFilter ? { deckId: deckFilter } : {}),
      ...(tagFilter ? { tags: [tagFilter] } : {}),
    },
    { initialNumItems: PAGE_SIZE },
  );

  const extraFilterCount =
    (sort !== "created-new" ? 1 : 0) + (deckFilter ? 1 : 0) + (tagFilter ? 1 : 0);
  const filtered = Boolean(debouncedSearch) || stateFilter !== undefined || extraFilterCount > 0;
  const cachedBrowse = !filtered ? readCached<FlashcardItem[]>(userId, "browse_first_page") : null;

  useEffect(() => {
    if (!filtered && userId && status !== "LoadingFirstPage") {
      writeCached(userId, "browse_first_page", results.slice(0, PAGE_SIZE));
    }
  }, [filtered, userId, status, results]);

  const displayResults = status === "LoadingFirstPage" && cachedBrowse ? cachedBrowse : results;
  const showLoading = status === "LoadingFirstPage" && !cachedBrowse;

  const handleSelect = useCallback((card: FlashcardItem) => {
    setSelected(card);
    setDetailOpen(true);
  }, []);

  const handleEndReached = useCallback(() => {
    if (status === "CanLoadMore") {
      loadMore(PAGE_SIZE);
    }
  }, [status, loadMore]);

  const renderCard = useCallback(
    (card: FlashcardItem) => <FlashcardRow card={card} showDeck onSelect={handleSelect} />,
    [handleSelect],
  );

  const clearAllFilters = () => {
    setSearch("");
    setStateFilter(undefined);
    setSort("created-new");
    setDeckFilter(undefined);
    setTagFilter(undefined);
  };

  return (
    <main {...style(uiStyles.tabScreen, browseMain)}>
      <section {...browseShell}>
        <header {...uiStyles.pageHeader}>
          <h1 {...uiStyles.displayHeading}>Browse</h1>
          <Button variant="ghost" onClick={() => setFiltersOpen(true)}>
            <SlidersIcon size={18} aria-hidden="true" />
            <span>Filters</span>
            {extraFilterCount > 0 ? <span {...filterBadge}>{extraFilterCount}</span> : null}
          </Button>
        </header>

        <div {...searchBox}>
          <input
            type="search"
            aria-label="Search flashcards"
            autoCapitalize="none"
            {...style(uiStyles.input, searchInput)}
            value={search}
            placeholder="Search flashcards"
            onChange={(event) => setSearch(event.target.value)}
          />
          <span {...searchIcon}>
            <SearchIcon size={18} aria-hidden="true" />
          </span>
          {search ? (
            <button
              type="button"
              aria-label="Clear search"
              {...clearButton}
              onClick={() => setSearch("")}
            >
              <XIcon size={18} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <StateFilterRow
          options={STATE_FILTERS}
          value={stateFilter}
          onChange={(next) => {
            startTransition(() => setStateFilter(next));
          }}
        />

        {showLoading ? (
          <LoadingState label="Loading flashcards…" />
        ) : displayResults.length > 0 ? (
          <VirtualList
            items={displayResults}
            itemKey={(card) => card.id}
            itemType={(card) => card.type}
            estimatedRowHeight={92}
            initialRowCount={7}
            overscan={6}
            keyboardDismissMode="on-drag"
            onEndReached={handleEndReached}
            renderItem={renderCard}
            footer={
              status === "LoadingMore" ? (
                <p {...uiStyles.metaText} style={{ paddingBlock: 16, textAlign: "center" }}>
                  Loading more…
                </p>
              ) : (
                <div style={{ height: 32 }} />
              )
            }
            {...listHost}
          />
        ) : filtered ? (
          <EmptyState
            title="No matches"
            action={
              <Button variant="outline" onClick={clearAllFilters}>
                Clear filters
              </Button>
            }
          >
            Try a different word or adjust your filters.
          </EmptyState>
        ) : (
          <EmptyState title="No flashcards yet">
            Cards you add to a deck will show up here.
          </EmptyState>
        )}

        <FlashcardDetailDialog card={selected} open={detailOpen} onOpenChange={setDetailOpen} />

        <Dialog.Root open={filtersOpen} onOpenChange={setFiltersOpen} presentation="adaptive">
          <Dialog.Viewport>
            <Dialog.Backdrop {...uiStyles.dialogBackdrop} />
            <Dialog.Popup {...uiStyles.dialogPopup}>
              <Dialog.Title {...uiStyles.sectionHeading}>Filters & sort</Dialog.Title>
              <div {...sheetBody}>
                <div {...uiStyles.field}>
                  <span {...uiStyles.labelText}>Sort by</span>
                  <div {...chipGrid}>
                    {SORT_OPTIONS.map((option) => {
                      const selectedSort = sort === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={selectedSort}
                          {...style(chip, selectedSort && chipSelected)}
                          onClick={() => {
                            hapticSelect();
                            startTransition(() => setSort(option.value));
                          }}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {deckNames && deckNames.length > 0 ? (
                  <div {...uiStyles.field}>
                    <span {...uiStyles.labelText}>Deck</span>
                    <div {...chipGrid}>
                      <button
                        type="button"
                        aria-pressed={!deckFilter}
                        {...style(chip, !deckFilter && chipSelected)}
                        onClick={() => {
                          hapticSelect();
                          startTransition(() => setDeckFilter(undefined));
                        }}
                      >
                        All decks
                      </button>
                      {deckNames.map((deck) => {
                        const isSelected = deckFilter === deck.id;
                        return (
                          <button
                            key={deck.id}
                            type="button"
                            aria-pressed={isSelected}
                            {...style(chip, isSelected && chipSelected)}
                            onClick={() => {
                              hapticSelect();
                              startTransition(() =>
                                setDeckFilter(isSelected ? undefined : deck.id),
                              );
                            }}
                          >
                            {deck.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {allTags && allTags.length > 0 ? (
                  <div {...uiStyles.field}>
                    <span {...uiStyles.labelText}>Tag</span>
                    <div {...chipGrid}>
                      <button
                        type="button"
                        aria-pressed={!tagFilter}
                        {...style(chip, !tagFilter && chipSelected)}
                        onClick={() => {
                          hapticSelect();
                          startTransition(() => setTagFilter(undefined));
                        }}
                      >
                        Any tag
                      </button>
                      {allTags.map((tag) => {
                        const isSelected = tagFilter === tag;
                        return (
                          <button
                            key={tag}
                            type="button"
                            aria-pressed={isSelected}
                            {...style(chip, isSelected && chipSelected)}
                            onClick={() => {
                              hapticSelect();
                              startTransition(() => setTagFilter(isSelected ? undefined : tag));
                            }}
                          >
                            #{tag}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>

              <div {...uiStyles.dialogActions}>
                {extraFilterCount > 0 ? (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setSort("created-new");
                      setDeckFilter(undefined);
                      setTagFilter(undefined);
                    }}
                  >
                    Reset
                  </Button>
                ) : null}
                <Dialog.Close {...buttonStyle("primary")}>Done</Dialog.Close>
              </div>
            </Dialog.Popup>
          </Dialog.Viewport>
        </Dialog.Root>
      </section>
    </main>
  );
}
