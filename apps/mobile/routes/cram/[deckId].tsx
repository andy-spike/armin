import { useEffect, useMemo, useState } from "react";
import { style, useParams, useSearchParams } from "one";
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
import {
  card,
  cardMeta,
  dock,
  RatingButtons,
  RevealedAnswer,
  session,
  truncated,
  utilityBar,
} from "../../components/review-session-styles";
import { StateChip } from "../../components/StateChip";
import { EmptyState, LoadingState } from "../../components/States";
import { useSessionUserId } from "../../lib/auth-client";
import { cardTypeLabel, errorMessage, newRequestId, plural } from "../../lib/format";
import { hapticRate, hapticReveal, hapticSelect } from "../../lib/haptics";
import { queryNowBucket, readCachedDeck } from "../../lib/local-cache";
import { fetchPrivateMediaDataUrl, prefetchCardMedia } from "../../lib/media";
import { uiStyles } from "../../lib/theme";

export { ScreenError as ErrorBoundary } from "../../components/ScreenError";

type CramUndo = {
  cramLogId: Id<"cramLogs">;
  reviewUnitId: Id<"reviewUnits">;
};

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
            <span {...uiStyles.metaText} style={{ flexShrink: 0 }}>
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
                <RatingButtons
                  suggestedRating={suggestedRating}
                  onRate={(rating) => void handleRate(rating)}
                />
              ) : (
                <Button large action onClick={handleReveal}>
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

export default function CramScreen() {
  return (
    <AuthGate>
      <CramSessionContent />
    </AuthGate>
  );
}
