import { useEffect, useMemo, useState, type ReactNode } from "react";
import { style, useParams, useSearchParams } from "one";
import { Values, useValue } from "one/values";
import { useMutation, useQuery } from "convex/react";
import { matchesTypeAnswer, renderClozeText } from "@armin/core/flashcard-rules";
import type {
  ClozeContent,
  ImageOcclusionContent,
  TypeAnswerContent,
} from "@armin/core/flashcard-types";
import { api } from "@armin/backend/api";
import type { Id, ReviewQueueItem } from "@armin/backend/types";
import { AnswerCheck } from "../../components/AnswerCheck";
import { AuthGate } from "../../components/AuthGate";
import { BackButton } from "../../components/BackButton";
import { Button, ButtonLink } from "../../components/Button";
import { CardContent } from "../../components/CardContent";
import { CardInfoDialog } from "../../components/CardInfoDialog";
import { UndoIcon } from "../../components/Icons";
import { ImageOcclusionReview } from "../../components/ImageOcclusionReview";
import { ProgressBar } from "../../components/ProgressBar";
import { StateChip } from "../../components/StateChip";
import { EmptyState, LoadingState } from "../../components/States";
import { useSessionUserId } from "../../lib/auth-client";
import { cardTypeLabel, errorMessage, newRequestId, plural } from "../../lib/format";
import { hapticRate, hapticReveal, hapticSelect } from "../../lib/haptics";
import { queryNowBucket, readCachedDeck } from "../../lib/local-cache";
import { fetchPrivateMediaDataUrl, prefetchCardMedia } from "../../lib/media";
import { bottomInset, tokens, uiStyles } from "../../lib/theme";

const RATINGS = [
  { rating: 1 as const, label: "Again", color: tokens.again },
  { rating: 2 as const, label: "Hard", color: tokens.hard },
  { rating: 3 as const, label: "Good", color: tokens.good },
  { rating: 4 as const, label: "Easy", color: tokens.easy },
];

type CramUndo = {
  cramLogId: Id<"cramLogs">;
  reviewUnitId: Id<"reviewUnits">;
};

const session = style({
  display: "flex",
  flexDirection: "column",
  flex: "1 0 auto",
  width: "100%",
  maxWidth: 600,
  marginInline: "auto",
  paddingInline: 20,
  paddingTop: 20,
});

const card = style({
  display: "flex",
  flexDirection: "column",
  flex: "1 0 auto",
  gap: 20,
  minHeight: 240,
  marginTop: 20,
  padding: 24,
  borderRadius: 16,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: tokens.ui2,
  backgroundColor: tokens.paper,
});

const cardMeta = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 8,
  minHeight: 24,
});

const truncated = style({
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const answer = style({
  display: "flex",
  flexDirection: "column",
  gap: 20,
  paddingTop: 20,
  borderTopWidth: 1,
  borderTopStyle: "solid",
  borderTopColor: tokens.ui2,
});

const dock = style({
  position: "sticky",
  bottom: 0,
  backgroundColor: tokens.paper,
  paddingTop: 4,
  paddingBottom: `calc(16px + ${bottomInset})`,
});

const utilityBar = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 8,
  minHeight: 44,
  marginBottom: 4,
});

const ratingGrid = style({
  display: "grid",
  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  gap: 8,
});

const ratingButton = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  minHeight: 56,
  paddingBlock: 8,
  paddingInline: 4,
  borderRadius: 8,
  borderWidth: 0,
  color: tokens.onAccent,
  opacity: { default: 1, active: 0.85, disabled: 0.6 },
  transitionProperty: "opacity",
  transitionDuration: "80ms",
});

const suggested = style({
  outlineWidth: 2,
  outlineStyle: "solid",
  outlineColor: tokens.ink,
  outlineOffset: 2,
});

function parseStatesParam(raw: string | null) {
  if (!raw) return [0, 1, 2, 3];
  const parsed = raw
    .split(",")
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((value) => value >= 0 && value <= 3);
  return parsed.length > 0 ? parsed : [0, 1, 2, 3];
}

function CramSessionContent() {
  const { deckId } = useParams<{ deckId: string }>();
  const searchParams = useSearchParams();
  const userId = useSessionUserId() ?? "";
  const [now] = useState(queryNowBucket);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000) + 1);
  const [order, setOrder] = useState<Id<"reviewUnits">[] | null>(null);
  const [cursor, setCursor] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [typedEntry, setTypedEntry] = useState<{ key: string; text: string } | null>(null);
  const [lastUndo, setLastUndo] = useState<CramUndo | null>(null);
  const [undoBusy, setUndoBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [infoFlashcardId, setInfoFlashcardId] = useState<string | null>(null);

  const states = useMemo(() => parseStatesParam(searchParams.get("states")), [searchParams]);
  const tag = searchParams.get("tag") || undefined;
  const forgottenRaw = searchParams.get("forgotten");
  const forgottenWithinDays = forgottenRaw
    ? Number.parseInt(forgottenRaw, 10) || undefined
    : undefined;
  const includeLocked = searchParams.get("locked") === "1";
  const maxRaw = searchParams.get("max");
  const max = maxRaw ? Number.parseInt(maxRaw, 10) || undefined : undefined;

  const liveDeck = useQuery(api.decks.get, deckId ? { deckId, now } : "skip");
  const deck = liveDeck === undefined ? readCachedDeck(userId, deckId) : liveDeck;

  const queue = useQuery(
    api.cram.queue,
    deckId
      ? {
          deckId,
          states,
          tag,
          forgottenWithinDays,
          includeLocked,
          max,
          seed,
        }
      : "skip",
  );

  const activeOrder = useMemo(() => {
    if (order !== null) return order;
    return (queue?.items ?? []).map((item) => item.reviewUnitId);
  }, [order, queue]);

  const windowIds = useMemo(() => activeOrder.slice(cursor, cursor + 8), [activeOrder, cursor]);

  const hydratedItems = useQuery(
    api.review.items,
    windowIds.length > 0 ? { ids: windowIds } : "skip",
  );

  const byId = useMemo(
    () => new Map((hydratedItems ?? []).map((item) => [item.reviewUnitId, item])),
    [hydratedItems],
  );

  const currentUnitId = activeOrder[cursor] ?? null;
  const currentItem: ReviewQueueItem | null = currentUnitId
    ? (byId.get(currentUnitId) ?? null)
    : null;
  const turnKey = currentUnitId ? `${cursor}:${currentUnitId}` : null;

  useEffect(() => {
    if (!hydratedItems || hydratedItems.length < 2) return;
    const timer = setTimeout(() => {
      for (const upcoming of hydratedItems.slice(1, 3)) {
        if (upcoming.type === "image_occlusion") {
          const content = upcoming.content as ImageOcclusionContent;
          if (content.baseImage) void fetchPrivateMediaDataUrl(content.baseImage).catch(() => {});
        } else {
          prefetchCardMedia(upcoming.front);
          prefetchCardMedia(upcoming.back);
        }
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [hydratedItems]);

  const rateMutation = useMutation(api.cram.rate);
  const undoMutation = useMutation(api.cram.undo);

  const revealed = turnKey !== null && revealedKey === turnKey;
  const typedAnswer = turnKey !== null && typedEntry?.key === turnKey ? typedEntry.text : "";
  const remaining = Math.max(0, activeOrder.length - cursor);
  const totalInSession = completedCount + remaining;
  const progressRatio = totalInSession > 0 ? Math.min(1, completedCount / totalInSession) : 0;

  const isTypeAnswer = currentItem?.type === "type_answer";
  const isImageOcclusion = currentItem?.type === "image_occlusion";
  const clozeContent = currentItem?.type === "cloze" ? (currentItem.content as ClozeContent) : null;
  const clozeExtra = clozeContent?.extra;
  const isCorrect =
    currentItem !== null &&
    isTypeAnswer &&
    matchesTypeAnswer(typedAnswer, currentItem.content as TypeAnswerContent);
  const suggestedRating = isTypeAnswer ? (isCorrect ? 3 : 1) : null;

  const handleReveal = () => {
    if (!turnKey) return;
    hapticReveal();
    setRevealedKey(turnKey);
    setNotice(null);
  };

  const handleRate = async (rating: 1 | 2 | 3 | 4) => {
    if (!currentItem) return;
    const item = currentItem;
    hapticRate(rating);
    setRevealedKey(null);
    setTypedEntry(null);
    setNotice(null);

    const baseOrder = order ?? activeOrder;
    if (rating === 1) {
      const insertAt = Math.min(baseOrder.length, cursor + 3);
      const nextOrder = [
        ...baseOrder.slice(0, insertAt),
        item.reviewUnitId,
        ...baseOrder.slice(insertAt),
      ];
      setOrder(nextOrder);
    } else if (order === null) {
      setOrder(baseOrder);
    }
    setCursor((prev) => prev + 1);
    setCompletedCount((count) => count + 1);

    try {
      const result = await rateMutation({
        reviewUnitId: item.reviewUnitId,
        rating,
        requestId: newRequestId(),
      });
      if (result.status === "ok") {
        setLastUndo({ cramLogId: result.cramLogId, reviewUnitId: item.reviewUnitId });
      }
    } catch (error) {
      setNotice(errorMessage(error));
    }
  };

  const handleUndo = async () => {
    if (!lastUndo || undoBusy || cursor <= 0) return;
    setUndoBusy(true);
    hapticSelect();
    try {
      await undoMutation({ cramLogId: lastUndo.cramLogId, requestId: newRequestId() });
      setCursor((prev) => Math.max(0, prev - 1));
      setCompletedCount((count) => Math.max(0, count - 1));
      setRevealedKey(null);
      setLastUndo(null);
    } catch (error) {
      setNotice(errorMessage(error));
    }
    setUndoBusy(false);
  };

  const handleRestart = () => {
    setOrder(null);
    setCursor(0);
    setCompletedCount(0);
    setRevealedKey(null);
    setTypedEntry(null);
    setLastUndo(null);
    setNotice(null);
    setSeed((prev) => prev + 1);
  };

  const isLoading = queue === undefined || (windowIds.length > 0 && currentItem === null);

  return (
    <main {...style(uiStyles.screen, { paddingBottom: 0 })}>
      <div {...session}>
        <BackButton label="Deck" fallback={deckId ? `/deck/${deckId}` : "/decks"} />
        <header {...uiStyles.pageHeader}>
          <div style={{ minWidth: 0 }}>
            <h1 {...style(uiStyles.sectionHeading, truncated)}>{deck?.name ?? "Practice"}</h1>
            <p {...uiStyles.metaText}>Practice only · doesn’t change schedule</p>
          </div>
          {remaining > 0 ? (
            <span {...uiStyles.monoText} style={{ flexShrink: 0, color: tokens.muted }}>
              {remaining} left
            </span>
          ) : null}
        </header>

        {remaining > 0 ? (
          <ProgressBar ratio={progressRatio} value={completedCount} max={totalInSession} />
        ) : null}

        {isLoading ? (
          <LoadingState label="Preparing practice cards…" />
        ) : !currentItem ? (
          <EmptyState
            title={completedCount > 0 ? "Practice complete" : "No matching cards"}
            action={
              <>
                {completedCount > 0 ? (
                  <Button variant="outline" onClick={handleRestart}>
                    Practice again
                  </Button>
                ) : null}
                <ButtonLink href={deckId ? `/deck/${deckId}` : "/decks"} variant="outline">
                  Back to deck
                </ButtonLink>
              </>
            }
          >
            {completedCount > 0
              ? `You practiced ${plural(completedCount, "card")}. Your review schedule wasn’t changed.`
              : "Try broadening your practice filters."}
          </EmptyState>
        ) : (
          <>
            <article key={turnKey ?? currentItem.reviewUnitId} {...card}>
              <div {...cardMeta}>
                <span {...style(uiStyles.labelText, truncated)}>
                  {cardTypeLabel(currentItem.type)}
                </span>
                {currentItem.isNew ? <StateChip state={0} /> : null}
              </div>

              {isImageOcclusion ? (
                <ImageOcclusionReview
                  content={currentItem.content as ImageOcclusionContent}
                  targetId={currentItem.subKey}
                  flipped={revealed}
                />
              ) : (
                <>
                  <CardContent source={currentItem.front} size="prompt" />

                  {isTypeAnswer && !revealed ? (
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        handleReveal();
                      }}
                    >
                      <input
                        type="text"
                        aria-label="Your answer"
                        autoCapitalize="none"
                        autoComplete="off"
                        autoCorrect="off"
                        spellCheck={false}
                        {...uiStyles.input}
                        value={typedAnswer}
                        placeholder="Type your answer…"
                        onChange={(event) => {
                          if (turnKey) {
                            setTypedEntry({ key: turnKey, text: event.target.value });
                          }
                        }}
                      />
                    </form>
                  ) : null}

                  {revealed ? (
                    <RevealedAnswer>
                      {isTypeAnswer ? (
                        <AnswerCheck
                          typed={typedAnswer}
                          answer={currentItem.back}
                          correct={isCorrect}
                        />
                      ) : null}
                      {!isTypeAnswer || isCorrect || !typedAnswer.trim() ? (
                        <CardContent
                          source={
                            clozeContent && clozeExtra
                              ? renderClozeText(clozeContent.text, null)
                              : currentItem.back
                          }
                        />
                      ) : null}
                      {clozeExtra ? <CardContent source={clozeExtra} /> : null}
                    </RevealedAnswer>
                  ) : null}
                </>
              )}
            </article>

            <div {...dock}>
              <div {...utilityBar}>
                {lastUndo ? (
                  <Button variant="ghost" disabled={undoBusy} onClick={() => void handleUndo()}>
                    <UndoIcon size={16} aria-hidden="true" />
                    Undo
                  </Button>
                ) : (
                  <span />
                )}
                {notice ? (
                  <p role="status" {...uiStyles.mutedText} style={{ fontSize: 14 }}>
                    {notice}
                  </p>
                ) : null}
                <Button
                  variant="ghost"
                  align="end"
                  onClick={() => setInfoFlashcardId(currentItem.flashcardId)}
                >
                  Info
                </Button>
              </div>

              {revealed ? (
                <div role="group" aria-label="Rate your recall" {...ratingGrid}>
                  {RATINGS.map(({ rating, label, color }) => (
                    <button
                      key={rating}
                      type="button"
                      {...style(ratingButton, rating === suggestedRating && suggested)}
                      style={{ backgroundColor: color }}
                      onClick={() => void handleRate(rating)}
                    >
                      <span style={{ fontSize: 15, fontWeight: 600, lineHeight: "20px" }}>
                        {label}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <Button large onClick={handleReveal}>
                  {isTypeAnswer ? "Check answer" : "Show answer"}
                </Button>
              )}
            </div>
          </>
        )}
      </div>

      <CardInfoDialog
        flashcardId={infoFlashcardId}
        open={infoFlashcardId !== null}
        onOpenChange={(next) => {
          if (!next) setInfoFlashcardId(null);
        }}
      />
    </main>
  );
}

function RevealedAnswer({ children }: { children: ReactNode }) {
  const opacity = useValue(0);
  const translateY = useValue(5);

  useEffect(() => {
    void opacity.setSource(Values.timing(1, { duration: 110 }));
    void translateY.setSource(Values.timing(0, { duration: 110 }));
  }, [opacity, translateY]);

  return (
    <div {...answer} motion={{ opacity, translateY }}>
      {children}
    </div>
  );
}

export default function CramScreen() {
  return (
    <AuthGate>
      <CramSessionContent />
    </AuthGate>
  );
}
