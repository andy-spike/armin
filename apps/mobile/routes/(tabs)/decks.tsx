import { useEffect, useMemo, useState } from "react";
import { Link, style, useRouter } from "one";
import { useQuery } from "convex/react";
import { api } from "@armin/backend/api";
import type { DeckWithStats } from "@armin/backend/types";
import { Button } from "../../components/Button";
import { CreateDeckDialog } from "../../components/CreateDeckDialog";
import { FabButton } from "../../components/FabButton";
import { PinIcon, PlusIcon } from "../../components/Icons";
import { EmptyState, LoadingState } from "../../components/States";
import { useSessionUserId } from "../../lib/auth-client";
import { plural } from "../../lib/format";
import { readCached, writeCached } from "../../lib/local-cache";
import { prewarmDeck } from "../../lib/prewarm";
import { tokens, uiStyles } from "../../lib/theme";
import { useStudyClock } from "../../lib/use-study-clock";

const deckRow = style({
  display: "flex",
  flexDirection: "column",
  gap: 10,
  paddingBlock: 16,
  borderBottomWidth: 1,
  borderBottomStyle: "solid",
  borderBottomColor: tokens.ui,
  backgroundColor: { default: "transparent", active: tokens.bg2 },
});

const deckTop = style({
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: 16,
});

const deckText = style({
  display: "flex",
  flexDirection: "column",
  gap: 2,
  minWidth: 0,
});

const deckName = style({
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 2,
  overflow: "hidden",
  fontFamily: tokens.fontSerif,
  fontSize: 19,
  fontWeight: 600,
  lineHeight: "26px",
  letterSpacing: "-0.01em",
  color: tokens.ink,
});

const deckDescription = style({
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 1,
  overflow: "hidden",
  fontSize: 14,
  lineHeight: "20px",
  color: tokens.muted,
});

const duePill = style({
  flexShrink: 0,
  paddingBlock: 3,
  paddingInline: 10,
  borderRadius: 999,
  backgroundColor: tokens.accentTint,
  color: tokens.accentDeep,
  fontSize: 13,
  fontWeight: 600,
  lineHeight: "20px",
  fontVariantNumeric: "tabular-nums",
});

const deckMeta = style({
  display: "flex",
  alignItems: "center",
  gap: 12,
});

const masteryTrack = style({
  flex: 1,
  height: 3,
  borderRadius: 999,
  backgroundColor: tokens.ui,
  overflow: "hidden",
});

const masteryFill = style({
  height: 3,
  borderRadius: 999,
  backgroundColor: tokens.accent,
});

function DeckRow({ deck }: { deck: DeckWithStats }) {
  const warm = () => prewarmDeck(deck.id);

  return (
    <Link href={`/deck/${deck.id}`} {...deckRow} onPointerDown={warm} onTouchStart={warm}>
      <span {...deckTop}>
        <span {...deckText}>
          <span {...deckName}>{deck.name}</span>
          {deck.description ? <span {...deckDescription}>{deck.description}</span> : null}
        </span>
        {deck.due > 0 ? <span {...duePill}>{deck.due} due</span> : null}
      </span>
      <span {...deckMeta}>
        {deck.pinnedAt ? (
          <span role="img" aria-label="Pinned" style={{ display: "flex", color: tokens.muted }}>
            <PinIcon size={14} aria-hidden="true" />
          </span>
        ) : null}
        {deck.total > 0 ? (
          <>
            <span {...uiStyles.metaText}>
              {deck.learned} of {deck.total} learned
              {deck.newCount > 0 ? ` · ${deck.newCount} new` : ""}
            </span>
            <span aria-hidden="true" {...masteryTrack}>
              <span
                {...masteryFill}
                style={{
                  display: "block",
                  width: `${Math.min(100, (deck.learned / deck.total) * 100)}%`,
                }}
              />
            </span>
          </>
        ) : (
          <span {...uiStyles.metaText}>No cards yet</span>
        )}
      </span>
    </Link>
  );
}

export default function DecksTabScreen() {
  const router = useRouter();
  const userId = useSessionUserId() ?? "";
  const [now] = useStudyClock();
  const [createOpen, setCreateOpen] = useState(false);
  const liveDecks = useQuery(api.decks.list, { now });
  const cachedDecks = readCached<DeckWithStats[]>(userId, "decks_list");

  useEffect(() => {
    if (userId && liveDecks !== undefined) {
      writeCached(userId, "decks_list", liveDecks);
    }
  }, [userId, liveDecks]);

  const decks = liveDecks ?? cachedDecks ?? undefined;

  const sortedDecks = useMemo(() => {
    if (!decks) return [];
    return [...decks].sort((a, b) => {
      if (a.pinnedAt && !b.pinnedAt) return -1;
      if (!a.pinnedAt && b.pinnedAt) return 1;
      if (b.due !== a.due) return b.due - a.due;
      return a.name.localeCompare(b.name);
    });
  }, [decks]);

  const totalDue = useMemo(
    () => sortedDecks.reduce((sum, deck) => sum + deck.due, 0),
    [sortedDecks],
  );

  return (
    <div {...uiStyles.screenShell}>
      <main {...uiStyles.tabScrollBody}>
        <section {...uiStyles.content}>
          <header {...uiStyles.pageHeader}>
            <h1 {...uiStyles.displayHeading}>Decks</h1>
            {sortedDecks.length > 0 && process.env.ONE_PLATFORM !== "android" ? (
              <Button variant="outline" onClick={() => setCreateOpen(true)}>
                <PlusIcon size={18} aria-hidden="true" />
                New deck
              </Button>
            ) : null}
          </header>

          {decks === undefined ? (
            <LoadingState label="Loading your decks…" />
          ) : sortedDecks.length === 0 ? (
            <EmptyState
              title="Start with one deck"
              action={<Button onClick={() => setCreateOpen(true)}>Create deck</Button>}
            >
              A deck holds the cards for one subject, and the order they build on each other.
            </EmptyState>
          ) : (
            <>
              <p {...uiStyles.mutedText} style={{ marginBottom: 16 }}>
                {plural(sortedDecks.length, "deck")} ·{" "}
                {totalDue > 0 ? `${totalDue} due today` : "nothing due"}
              </p>
              <div
                {...uiStyles.ruledList}
                style={{ paddingBottom: process.env.ONE_PLATFORM === "android" ? 80 : 0 }}
              >
                {sortedDecks.map((deck) => (
                  <DeckRow key={deck.id} deck={deck} />
                ))}
              </div>
            </>
          )}
        </section>
      </main>

      {sortedDecks.length > 0 ? (
        <FabButton label="New deck" aboveTabBar onPress={() => setCreateOpen(true)} />
      ) : null}

      <CreateDeckDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(deckId) => router.push(`/deck/${deckId}`)}
      />
    </div>
  );
}
