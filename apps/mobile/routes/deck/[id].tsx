import { useEffect, useState } from "react";
import { style, useParams, useRouter } from "one";
import { useMutation, useQuery } from "convex/react";
import { ActionMenu } from "../../components/ActionMenu";
import { api } from "@armin/backend/api";
import { AuthGate } from "../../components/AuthGate";
import { BackButton } from "../../components/BackButton";
import { Button, ButtonLink } from "../../components/Button";
import { CardFormDialog } from "../../components/CardFormDialog";
import { CramDialog } from "../../components/CramDialog";
import {
  DeckSchedulingDialog,
  DeleteDeckDialog,
  EditDeckDialog,
} from "../../components/DeckEditDialog";
import { FabButton } from "../../components/FabButton";
import { FlashcardList } from "../../components/FlashcardList";
import { MoreVerticalIcon, PlusIcon } from "../../components/Icons";
import { EmptyState, LoadingState } from "../../components/States";
import { useSessionUserId } from "../../lib/auth-client";
import { hapticSelect } from "../../lib/haptics";
import { readCachedDeck } from "../../lib/local-cache";
import { prewarmDeckReview } from "../../lib/prewarm";
import { tokens, uiStyles } from "../../lib/theme";
import { useStudyClock } from "../../lib/use-study-clock";

export { ScreenError as ErrorBoundary } from "../../components/ScreenError";

const PAGE_SIZE = 50;
const REVIEW_PREWARM_DELAY_MS = 400;

const topBar = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 8,
});

const deckHeader = style({
  display: "flex",
  flexDirection: "column",
  gap: 6,
  marginTop: 4,
});

const statRow = style({
  display: "grid",
  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  marginTop: 20,
  marginBottom: 0,
  marginInline: 0,
  padding: 16,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: tokens.border,
  backgroundColor: tokens.surface,
});

const statValue = style({
  display: "flex",
  alignItems: "center",
  gap: 6,
  margin: 0,
  marginTop: 4,
  fontFamily: tokens.fontDisplay,
  fontSize: 32,
  fontWeight: 800,
  lineHeight: "32px",
  color: tokens.ink,
  fontVariantNumeric: "tabular-nums",
});

const dueDot = style({
  flexShrink: 0,
  width: 8,
  height: 8,
  backgroundColor: tokens.due,
});

const actionRow = style({
  display: "grid",
  gridTemplateColumns: "1fr auto",
  gap: 10,
  marginTop: 20,
  marginBottom: 36,
});

function DeckDetailContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [now] = useStudyClock();
  const [addOpen, setAddOpen] = useState(false);
  const [cramOpen, setCramOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const userId = useSessionUserId() ?? "";
  const liveDeck = useQuery(api.decks.get, id ? { deckId: id, now } : "skip");
  const deck = liveDeck === undefined ? readCachedDeck(userId, id) : liveDeck;
  const reviewableId = deck && deck.total > 0 ? deck.id : null;
  const setPinnedMutation = useMutation(api.decks.setPinned);

  useEffect(() => {
    if (!reviewableId) return;
    const timer = setTimeout(() => prewarmDeckReview(reviewableId), REVIEW_PREWARM_DELAY_MS);
    return () => clearTimeout(timer);
  }, [reviewableId]);

  const cards = useQuery(
    api.flashcards.browsePage,
    id
      ? {
          deckId: id,
          sort: "created-new",
          paginationOpts: { numItems: PAGE_SIZE, cursor: null },
        }
      : "skip",
  );

  const handleTogglePin = async () => {
    if (!deck) return;
    hapticSelect();
    await setPinnedMutation({ deckId: deck.id, pinned: !deck.pinnedAt });
  };

  return (
    <div {...uiStyles.screenShell}>
      <main {...uiStyles.scrollBody}>
        <section {...uiStyles.content}>
          <div {...topBar}>
            <BackButton label="Decks" fallback="/decks" />
            {deck ? (
              <ActionMenu
                label="Deck options"
                groups={[
                  [
                    ...(deck.total > 0
                      ? [{ label: "Practice", onSelect: () => setCramOpen(true) }]
                      : []),
                    { label: "Edit deck", onSelect: () => setEditOpen(true) },
                    {
                      label: deck.pinnedAt ? "Unpin deck" : "Pin deck",
                      onSelect: () => void handleTogglePin(),
                    },
                    { label: "Deck scheduling", onSelect: () => setScheduleOpen(true) },
                  ],
                  [
                    {
                      label: "Delete deck",
                      destructive: true,
                      onSelect: () => setDeleteOpen(true),
                    },
                  ],
                ]}
              >
                <MoreVerticalIcon size={20} />
              </ActionMenu>
            ) : null}
          </div>

          {deck === undefined ? (
            <LoadingState label="Opening deck…" />
          ) : deck === null ? (
            <EmptyState title="Deck not found">
              It may have been deleted, or it belongs to another account.
            </EmptyState>
          ) : (
            <>
              <header {...deckHeader}>
                <h1 {...uiStyles.displayHeading}>{deck.name}</h1>
                {deck.description ? <p {...uiStyles.mutedText}>{deck.description}</p> : null}
              </header>

              {deck.total > 0 ? (
                <>
                  <dl {...statRow}>
                    {[
                      { label: "Due", value: deck.due },
                      { label: "New", value: deck.newCount },
                      { label: "Learned", value: deck.learned },
                      { label: "Cards", value: deck.total },
                    ].map((stat) => (
                      <div key={stat.label}>
                        <dt {...uiStyles.labelText}>{stat.label}</dt>
                        <dd {...statValue}>
                          {stat.label === "Due" && stat.value > 0 ? (
                            <span aria-hidden="true" {...dueDot} />
                          ) : null}
                          {stat.value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <div {...actionRow}>
                    <ButtonLink
                      href={`/review/${deck.id}`}
                      variant={deck.due > 0 ? "primary" : "outline"}
                      onPressIn={() => prewarmDeckReview(deck.id)}
                    >
                      {deck.due > 0 ? `Review ${deck.due} due` : "Review deck"}
                    </ButtonLink>
                    <Button variant="outline" onClick={() => setCramOpen(true)}>
                      Practice
                    </Button>
                  </div>
                  {process.env.ONE_PLATFORM !== "android" ? (
                    <div style={{ marginTop: -24, marginBottom: 28 }}>
                      <Button variant="ghost" onClick={() => setAddOpen(true)}>
                        <PlusIcon size={18} aria-hidden="true" />
                        Add card
                      </Button>
                    </div>
                  ) : null}
                </>
              ) : null}

              {cards === undefined ? (
                <LoadingState label="Loading flashcards…" />
              ) : cards.page.length === 0 ? (
                <EmptyState
                  title="No flashcards yet"
                  action={<Button onClick={() => setAddOpen(true)}>Add card</Button>}
                >
                  Start with one idea the rest of this subject depends on.
                </EmptyState>
              ) : (
                <section style={{ paddingBottom: process.env.ONE_PLATFORM === "android" ? 80 : 0 }}>
                  <h2 {...uiStyles.sectionHeading} style={{ marginBottom: 12 }}>
                    Flashcards
                  </h2>
                  <FlashcardList cards={cards.page} />
                  {cards.isDone ? null : (
                    <p {...uiStyles.metaText} style={{ marginTop: 16, textAlign: "center" }}>
                      Showing the newest {cards.page.length}. Use Browse to find the rest.
                    </p>
                  )}
                </section>
              )}
            </>
          )}
        </section>
      </main>

      {deck && deck.total > 0 ? (
        <FabButton label="Add card" onPress={() => setAddOpen(true)} />
      ) : null}

      {deck ? (
        <>
          <CardFormDialog deckId={deck.id} open={addOpen} onOpenChange={setAddOpen} />
          <CramDialog deckId={deck.id} open={cramOpen} onOpenChange={setCramOpen} />
          <EditDeckDialog deck={deck} open={editOpen} onOpenChange={setEditOpen} />
          <DeckSchedulingDialog
            deckId={deck.id}
            open={scheduleOpen}
            onOpenChange={setScheduleOpen}
          />
          <DeleteDeckDialog
            deckId={deck.id}
            deckName={deck.name}
            cardCount={deck.total}
            open={deleteOpen}
            onOpenChange={setDeleteOpen}
            onDeleted={() => {
              void router.replace("/decks");
            }}
          />
        </>
      ) : null}
    </div>
  );
}

export default function DeckDetailScreen() {
  return (
    <AuthGate>
      <DeckDetailContent />
    </AuthGate>
  );
}
