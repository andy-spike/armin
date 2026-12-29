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

export { ScreenError as ErrorBoundary } from "../../components/ScreenError";

const deckStack = style({
  display: "flex",
  flexDirection: "column",
  gap: 10,
});

const deckTile = style({
  display: "flex",
  flexDirection: "column",
  gap: 12,
  padding: 16,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: tokens.border,
  backgroundColor: { default: tokens.surface, active: tokens.surfaceSunken },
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
  fontSize: 19,
  fontWeight: 700,
  lineHeight: "26px",
  letterSpacing: "-0.01em",
  color: tokens.ink,
});

const deckDescription = style({
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 1,
  overflow: "hidden",
  fontSize: 15,
  lineHeight: "20px",
  color: tokens.muted,
});

const deckLearned = style({
  display: "flex",
  flexDirection: "column",
  gap: 6,
});

const learnedTrack = style({
  display: "block",
  height: 6,
  backgroundColor: tokens.border,
  overflow: "hidden",
});

const learnedFill = style({
  display: "block",
  height: 6,
  backgroundColor: tokens.accent,
});

const deckCounts = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  columnGap: 12,
  rowGap: 4,
});

const countMark = style({
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
});

const countDot = style({
  flexShrink: 0,
  width: 8,
  height: 8,
});

function DeckCount({
  color,
  label,
  emphatic = false,
}: {
  color: string;
  label: string;
  emphatic?: boolean;
}) {
  return (
    <span {...countMark}>
      <span aria-hidden="true" {...countDot} style={{ backgroundColor: color }} />
      <span
        {...uiStyles.metaText}
        style={emphatic ? { color: tokens.ink, fontWeight: 600 } : undefined}
      >
        {label}
      </span>
    </span>
  );
}

function DeckTile({ deck }: { deck: DeckWithStats }) {
  const warm = () => prewarmDeck(deck.id);
  const learned = deck.total > 0 ? Math.min(100, (deck.learned / deck.total) * 100) : 0;

  return (
    <Link href={`/deck/${deck.id}`} {...deckTile} onPointerDown={warm} onTouchStart={warm}>
      <span {...deckTop}>
        <span {...deckText}>
          <span {...deckName}>{deck.name}</span>
          {deck.description ? <span {...deckDescription}>{deck.description}</span> : null}
        </span>
        {deck.pinnedAt ? (
          <span
            role="img"
            aria-label="Pinned"
            style={{ display: "flex", flexShrink: 0, marginTop: 6, color: tokens.muted }}
          >
            <PinIcon size={14} aria-hidden="true" />
          </span>
        ) : null}
      </span>
      {deck.total > 0 ? (
        <>
          <span {...deckLearned}>
            <span {...uiStyles.metaText}>
              {deck.learned} of {deck.total} learned
            </span>
            <span aria-hidden="true" {...learnedTrack}>
              <span {...learnedFill} style={{ width: `${learned}%` }} />
            </span>
          </span>
          <span {...deckCounts}>
            {deck.due > 0 ? (
              <DeckCount color={tokens.due} label={`${deck.due} due`} emphatic />
            ) : null}
            {deck.newCount > 0 ? (
              <DeckCount color={tokens.newMark} label={`${deck.newCount} new`} />
            ) : null}
            {deck.learning > 0 ? (
              <DeckCount color={tokens.learningMark} label={`${deck.learning} learning`} />
            ) : null}
            {deck.due === 0 && deck.newCount === 0 ? (
              <span {...uiStyles.metaText}>All caught up</span>
            ) : null}
          </span>
        </>
      ) : (
        <span {...uiStyles.metaText}>No cards yet</span>
      )}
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
                {...deckStack}
                style={{ paddingBottom: process.env.ONE_PLATFORM === "android" ? 80 : 0 }}
              >
                {sortedDecks.map((deck) => (
                  <DeckTile key={deck.id} deck={deck} />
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
