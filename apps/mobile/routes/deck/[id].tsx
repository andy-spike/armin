import { useEffect, useState } from "react";
import { style, useParams, useRouter } from "one";
import { Menu } from "one/ui";
import { useMutation, useQuery } from "convex/react";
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

const PAGE_SIZE = 50;
const REVIEW_PREWARM_DELAY_MS = 400;

const topBar = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 8,
});

const iconTrigger = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: 40,
  height: 40,
  marginInlineEnd: -8,
  borderWidth: 0,
  borderRadius: 999,
  backgroundColor: { default: "transparent", active: tokens.bg2 },
  color: tokens.muted,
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
  paddingBlock: 12,
  borderBlockWidth: 1,
  borderBlockStyle: "solid",
  borderBlockColor: tokens.ui2,
});

const statValue = style({
  margin: 0,
  fontSize: 18,
  fontWeight: 500,
  lineHeight: "26px",
  color: tokens.ink,
  fontVariantNumeric: "tabular-nums",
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
              <Menu.Root>
                <Menu.Trigger aria-label="Deck options" {...iconTrigger}>
                  <MoreVerticalIcon size={20} />
                </Menu.Trigger>
                <Menu.Popup side="bottom" align="end">
                  {deck.total > 0 ? (
                    <Menu.Item onClick={() => setCramOpen(true)}>Practice / Cram</Menu.Item>
                  ) : null}
                  <Menu.Item onClick={() => setEditOpen(true)}>Edit deck</Menu.Item>
                  <Menu.Item onClick={() => void handleTogglePin()}>
                    {deck.pinnedAt ? "Unpin deck" : "Pin deck"}
                  </Menu.Item>
                  <Menu.Item onClick={() => setScheduleOpen(true)}>Deck scheduling</Menu.Item>
                  <Menu.Separator />
                  <Menu.Item onClick={() => setDeleteOpen(true)}>Delete deck</Menu.Item>
                </Menu.Popup>
              </Menu.Root>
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
                        <dd
                          {...statValue}
                          style={
                            stat.label === "Due" && stat.value > 0
                              ? { color: tokens.accent }
                              : undefined
                          }
                        >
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
