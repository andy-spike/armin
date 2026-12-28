import { startTransition, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { style } from "one";
import { Menu } from "one/ui";
import { Values, useValue } from "one/values";
import { useMutation, useQuery } from "convex/react";
import { matchesTypeAnswer, renderClozeText } from "@armin/core/flashcard-rules";
import type {
  ClozeContent,
  ImageOcclusionContent,
  TypeAnswerContent,
} from "@armin/core/flashcard-types";
import { api } from "@armin/backend/api";
import type { BuryUnit, Id, ReviewQueueItem } from "@armin/backend/types";
import { useSessionUserId } from "../lib/auth-client";
import {
  cardTypeLabel,
  errorMessage,
  formatRelativeDue,
  newRequestId,
  plural,
} from "../lib/format";
import { hapticRate, hapticReveal, hapticSelect } from "../lib/haptics";
import { readCached, writeCached } from "../lib/local-cache";
import { parseCard } from "../lib/markdown";
import { ensureMathReady, mathTree } from "../lib/mathml";
import { fetchPrivateMediaDataUrl, prefetchCardMedia } from "../lib/media";
import { prewarmReviewPreview, REVIEW_WINDOW_SIZE } from "../lib/prewarm";
import { bottomInset, tokens, uiStyles } from "../lib/theme";
import { useLatest } from "../lib/use-latest";
import { useStudyClock } from "../lib/use-study-clock";
import { AnswerCheck } from "./AnswerCheck";
import { BackButton } from "./BackButton";
import { Button, ButtonLink } from "./Button";
import { CardContent } from "./CardContent";
import { CardFormDialog, isMobileEditableType } from "./CardFormDialog";
import { CardInfoDialog } from "./CardInfoDialog";
import { DeleteCardDialog } from "./DeleteCardDialog";
import { MoreVerticalIcon, UndoIcon } from "./Icons";
import { ImageOcclusionReview } from "./ImageOcclusionReview";
import { ProgressBar } from "./ProgressBar";
import { StateChip } from "./StateChip";
import { EmptyState, LoadingState } from "./States";

type UndoAction =
  | {
      kind: "rate";
      reviewUnitId: Id<"reviewUnits">;
      reviewLogId: Id<"reviewLogs">;
      expectedVersion: number;
    }
  | {
      kind: "bury";
      flashcardId: Id<"flashcards">;
      units: BuryUnit[];
    };

type CachedReviewSnapshot = {
  remaining: number;
  item: ReviewQueueItem | null;
  intervals: [number, string][];
};

const SESSION_CLOCK_REFRESH_MS = 30_000;

const RATINGS = [
  { rating: 1 as const, label: "Again", color: tokens.again },
  { rating: 2 as const, label: "Hard", color: tokens.hard },
  { rating: 3 as const, label: "Good", color: tokens.good },
  { rating: 4 as const, label: "Easy", color: tokens.easy },
];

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
  minHeight: 28,
});

const metaRight = style({
  display: "flex",
  alignItems: "center",
  gap: 4,
  flexShrink: 0,
});

const iconTrigger = style({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: 36,
  height: 36,
  marginInlineEnd: -8,
  borderWidth: 0,
  borderRadius: 999,
  backgroundColor: { default: "transparent", active: tokens.bg2 },
  color: tokens.muted,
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

const tabDock = style({
  paddingBottom: { default: `calc(16px + ${bottomInset})`, android: 16 },
});

const reviewScreen = style({ paddingBottom: 0 });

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
  gap: 1,
  minHeight: 60,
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

function prewarmCardAst(source: string) {
  const parsed = parseCard(source);
  if (parsed.math.length > 0) {
    void ensureMathReady().then(() => {
      for (const token of parsed.math) {
        mathTree(token.tex, token.display);
      }
    });
  }
}

function prefetchItemAssets(item: ReviewQueueItem) {
  if (item.type === "image_occlusion") {
    const content = item.content as ImageOcclusionContent;
    if (content.baseImage) void fetchPrivateMediaDataUrl(content.baseImage).catch(() => {});
    if (content.header) prefetchCardMedia(content.header);
    if (content.extra) prefetchCardMedia(content.extra);
    return;
  }
  prefetchCardMedia(item.front);
  prefetchCardMedia(item.back);
  prewarmCardAst(item.front);
  prewarmCardAst(item.back);
}

export function ReviewSession({ deckId, deckName }: { deckId?: string; deckName?: string }) {
  const userId = useSessionUserId() ?? "";
  const [sessionNow, setSessionNow] = useStudyClock();
  const [revealedUnitId, setRevealedUnitId] = useState<string | null>(null);
  const [typedEntry, setTypedEntry] = useState<{ unitId: string; text: string } | null>(null);
  const [hiddenVersions, setHiddenVersions] = useState<Record<string, number>>({});
  const [actionBusy, setActionBusy] = useState(false);
  const [pendingMutations, setPendingMutations] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [completedCount, setCompletedCount] = useState(0);
  const [undoStack, setUndoStack] = useState<UndoAction[]>([]);
  const [infoFlashcardId, setInfoFlashcardId] = useState<string | null>(null);
  const [editFlashcardId, setEditFlashcardId] = useState<string | null>(null);
  const [deleteFlashcardId, setDeleteFlashcardId] = useState<Id<"flashcards"> | null>(null);

  const [started, setStarted] = useState(false);

  const mutationChainRef = useRef<Promise<void>>(Promise.resolve());
  const pendingMutationsRef = useRef(0);
  const actionBusyRef = useRef(false);
  const undoStackRef = useRef<UndoAction[]>([]);
  const lastUndo = undoStack.length > 0 ? undoStack[undoStack.length - 1] : null;

  const queue = useLatest(
    useQuery(api.review.queue, {
      ...(deckId ? { deckId } : {}),
      now: sessionNow,
    }),
  );
  const nextDueAt = queue?.nextDueAt ?? null;

  useEffect(() => {
    if (nextDueAt == null) return;
    const delay = Math.max(1_000, Math.min(nextDueAt - Date.now() + 1_000, 2 ** 31 - 1));
    const timer = setTimeout(() => {
      startTransition(() => setSessionNow(Date.now()));
    }, delay);
    return () => clearTimeout(timer);
  }, [nextDueAt, setSessionNow]);

  const pendingUnits = useMemo(
    () =>
      (queue?.items ?? []).filter(
        (unit) => (hiddenVersions[unit.reviewUnitId] ?? -1) < unit.version,
      ),
    [queue, hiddenVersions],
  );

  const windowUnits = useMemo(() => pendingUnits.slice(0, REVIEW_WINDOW_SIZE), [pendingUnits]);

  const liveItems = useQuery(
    api.review.items,
    windowUnits.length > 0 ? { ids: windowUnits.map((unit) => unit.reviewUnitId) } : "skip",
  );
  const latestItems = useLatest(liveItems);

  const visibleItems = useMemo(() => {
    const byId = new Map((latestItems ?? []).map((item) => [item.reviewUnitId, item]));
    return windowUnits.flatMap((unit) => {
      const item = byId.get(unit.reviewUnitId);
      return item && item.version >= unit.version ? [item] : [];
    });
  }, [latestItems, windowUnits]);

  const liveReady =
    queue !== undefined &&
    (windowUnits.length === 0 || liveItems !== undefined || visibleItems.length > 0);

  useEffect(() => {
    if (!liveReady || started) return;
    const timer = setTimeout(() => {
      startTransition(() => setStarted(true));
    }, 0);
    return () => clearTimeout(timer);
  }, [liveReady, started]);

  const cachedSnapshot =
    deckId || started ? null : readCached<CachedReviewSnapshot>(userId, "review_home");

  const currentItem: ReviewQueueItem | null = liveReady
    ? (visibleItems[0] ?? null)
    : (cachedSnapshot?.item ?? null);

  const preview = useQuery(
    api.review.preview,
    liveReady && currentItem ? { reviewUnitId: currentItem.reviewUnitId, now: sessionNow } : "skip",
  );

  const editCardDoc = useQuery(
    api.flashcards.get,
    editFlashcardId ? { flashcardId: editFlashcardId } : "skip",
  );

  useEffect(() => {
    if (!visibleItems.length) return;
    const timer = setTimeout(() => {
      for (const upcoming of visibleItems.slice(1, 3)) {
        prefetchItemAssets(upcoming);
        prewarmReviewPreview(upcoming.reviewUnitId, sessionNow);
      }
      if (visibleItems[0] && visibleItems[0].type !== "image_occlusion") {
        prewarmCardAst(visibleItems[0].back);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [visibleItems, sessionNow]);

  const intervalByRating = useMemo(() => {
    const map = new Map<number, string>();
    if (preview?.options) {
      for (const option of preview.options) {
        map.set(option.rating, option.label);
      }
    } else if (!liveReady && cachedSnapshot?.intervals) {
      for (const [rating, label] of cachedSnapshot.intervals) {
        map.set(rating, label);
      }
    }
    return map;
  }, [preview, liveReady, cachedSnapshot]);

  const remaining = liveReady ? pendingUnits.length : (cachedSnapshot?.remaining ?? 0);

  useEffect(() => {
    if (deckId || !userId || !liveReady) return;
    const topItem = visibleItems[0] ?? null;
    const intervals: [number, string][] = (preview?.options ?? []).map((opt) => [
      opt.rating,
      opt.label,
    ]);
    writeCached(userId, "review_home", {
      remaining,
      item: topItem,
      intervals,
    } satisfies CachedReviewSnapshot);
  }, [deckId, userId, liveReady, visibleItems, remaining, preview]);

  const rateMutation = useMutation(api.review.rate);
  const undoMutation = useMutation(api.review.undo);
  const buryMutation = useMutation(api.review.bury);
  const unburyMutation = useMutation(api.review.unbury);
  const archiveMutation = useMutation(api.flashcards.setArchived);
  const flagVariantMutation = useMutation(api.concepts.flagShownVariant);

  const currentUnitId = currentItem?.reviewUnitId ?? null;
  const revealed = currentUnitId !== null && revealedUnitId === currentUnitId;
  const typedAnswer =
    currentUnitId !== null && typedEntry?.unitId === currentUnitId ? typedEntry.text : "";

  const totalInSession = completedCount + remaining;
  const progressRatio = totalInSession > 0 ? Math.min(1, completedCount / totalInSession) : 0;

  const refreshClockIfStale = (force = false) => {
    const now = Date.now();
    if (force || now - sessionNow >= SESSION_CLOCK_REFRESH_MS) {
      startTransition(() => setSessionNow(now));
    }
  };

  const pushUndo = (action: UndoAction) => {
    const next = [...undoStackRef.current, action];
    undoStackRef.current = next;
    startTransition(() => setUndoStack(next));
  };

  const popUndo = () => {
    const next = undoStackRef.current.slice(0, -1);
    undoStackRef.current = next;
    startTransition(() => setUndoStack(next));
  };

  const unhideUnits = (reviewUnitIds: Id<"reviewUnits">[]) => {
    setHiddenVersions((prev) => {
      const next = { ...prev };
      for (const reviewUnitId of reviewUnitIds) delete next[reviewUnitId];
      return next;
    });
  };

  const enqueueMutation = (task: () => Promise<void>) => {
    pendingMutationsRef.current += 1;
    setPendingMutations(pendingMutationsRef.current);
    const run = mutationChainRef.current.then(task);
    mutationChainRef.current = run
      .catch(() => {})
      .finally(() => {
        pendingMutationsRef.current -= 1;
        setPendingMutations(pendingMutationsRef.current);
      });
  };

  const hideFlashcardLocally = (flashcardId: Id<"flashcards">) => {
    const matches = pendingUnits.filter((entry) => entry.flashcardId === flashcardId);
    setRevealedUnitId(null);
    setTypedEntry(null);
    setHiddenVersions((prev) => {
      const next = { ...prev };
      for (const entry of matches) next[entry.reviewUnitId] = entry.version;
      return next;
    });
  };

  const handleReveal = () => {
    if (!currentUnitId) return;
    hapticReveal();
    setRevealedUnitId(currentUnitId);
    setNotice(null);
  };

  const handleRate = (rating: 1 | 2 | 3 | 4) => {
    if (!currentItem || !liveReady || actionBusyRef.current) return;
    const item = currentItem;
    const nextRemaining = remaining - 1;
    hapticRate(rating);
    setNotice(null);
    setRevealedUnitId((current) => (current === item.reviewUnitId ? null : current));
    setTypedEntry((entry) => (entry?.unitId === item.reviewUnitId ? null : entry));
    setHiddenVersions((prev) => ({ ...prev, [item.reviewUnitId]: item.version }));
    setCompletedCount((count) => count + 1);

    enqueueMutation(async () => {
      try {
        const result = await rateMutation({
          reviewUnitId: item.reviewUnitId,
          rating,
          expectedVersion: item.version,
          requestId: newRequestId(),
        });
        if (result.status === "ok") {
          pushUndo({
            kind: "rate",
            reviewUnitId: result.reviewUnitId,
            reviewLogId: result.reviewLogId,
            expectedVersion: result.version,
          });
          refreshClockIfStale(nextRemaining <= 0);
        } else {
          unhideUnits([item.reviewUnitId]);
          setCompletedCount((count) => Math.max(0, count - 1));
          setNotice(result.message);
          refreshClockIfStale(true);
        }
      } catch (error) {
        unhideUnits([item.reviewUnitId]);
        setCompletedCount((count) => Math.max(0, count - 1));
        setNotice(errorMessage(error));
      }
    });
  };

  const handleBury = async () => {
    if (!currentItem || !liveReady || actionBusyRef.current) return;
    const item = currentItem;
    const matches = pendingUnits.filter((entry) => entry.flashcardId === item.flashcardId);
    const buriedEntries = matches.length > 0 ? matches : [item];
    const nextRemaining = remaining - buriedEntries.length;

    actionBusyRef.current = true;
    setActionBusy(true);
    hapticSelect();
    setNotice("Buried until tomorrow.");
    setRevealedUnitId((current) => (current === item.reviewUnitId ? null : current));
    setTypedEntry((entry) => (entry?.unitId === item.reviewUnitId ? null : entry));
    setHiddenVersions((prev) => {
      const next = { ...prev };
      for (const entry of buriedEntries) next[entry.reviewUnitId] = entry.version;
      return next;
    });

    try {
      await mutationChainRef.current;
      const result = await buryMutation({
        flashcardId: item.flashcardId,
        requestId: newRequestId(),
      });
      if (result.status === "ok") {
        pushUndo({
          kind: "bury",
          flashcardId: result.flashcardId,
          units: result.units,
        });
        refreshClockIfStale(nextRemaining <= 0);
      } else {
        unhideUnits(buriedEntries.map((entry) => entry.reviewUnitId));
        setNotice(result.message);
      }
    } catch (error) {
      unhideUnits(buriedEntries.map((entry) => entry.reviewUnitId));
      setNotice(errorMessage(error));
    } finally {
      actionBusyRef.current = false;
      setActionBusy(false);
    }
  };

  const handleFlagVariant = async () => {
    if (!currentItem || currentItem.type !== "concept" || !liveReady) return;
    hapticSelect();
    setNotice(null);
    try {
      const result = await flagVariantMutation({
        reviewUnitId: currentItem.reviewUnitId,
        expectedVersion: currentItem.version,
      });
      if (result.status === "ok") {
        setRevealedUnitId(null);
        setNotice("Exercise flagged. Loaded another one.");
      } else {
        setNotice(result.message);
      }
    } catch (error) {
      setNotice(errorMessage(error));
    }
  };

  const handleArchiveCurrent = async () => {
    if (!currentItem || !liveReady || actionBusyRef.current) return;
    const id = currentItem.flashcardId;
    const matches = pendingUnits.filter((entry) => entry.flashcardId === id);
    const hiddenIds =
      matches.length > 0 ? matches.map((entry) => entry.reviewUnitId) : [currentItem.reviewUnitId];
    hapticSelect();
    hideFlashcardLocally(id);
    setNotice("Card archived.");
    try {
      await archiveMutation({ flashcardId: id, archived: true });
    } catch (error) {
      unhideUnits(hiddenIds);
      setNotice(errorMessage(error));
    }
  };

  const handleUndo = async () => {
    if (
      actionBusyRef.current ||
      !liveReady ||
      (undoStackRef.current.length === 0 && pendingMutationsRef.current === 0)
    )
      return;
    actionBusyRef.current = true;
    setActionBusy(true);
    setNotice(null);
    hapticSelect();
    try {
      await mutationChainRef.current;
      const entry = undoStackRef.current[undoStackRef.current.length - 1];
      if (!entry) return;
      if (entry.kind === "rate") {
        const result = await undoMutation({
          reviewLogId: entry.reviewLogId,
          expectedVersion: entry.expectedVersion,
          requestId: newRequestId(),
        });
        if (result.status === "ok") {
          unhideUnits([entry.reviewUnitId]);
          setCompletedCount((count) => Math.max(0, count - 1));
          popUndo();
          refreshClockIfStale(true);
        } else {
          setNotice(result.message);
        }
      } else {
        const result = await unburyMutation({
          flashcardId: entry.flashcardId,
          units: entry.units,
          requestId: newRequestId(),
        });
        if (result.status === "ok") {
          unhideUnits(entry.units.map((unit) => unit.reviewUnitId));
          popUndo();
          refreshClockIfStale(true);
        } else {
          setNotice(result.message);
        }
      }
    } catch (error) {
      setNotice(errorMessage(error));
    } finally {
      actionBusyRef.current = false;
      setActionBusy(false);
    }
  };

  const isLoading = !liveReady && !cachedSnapshot;

  const isTypeAnswer = currentItem?.type === "type_answer";
  const isImageOcclusion = currentItem?.type === "image_occlusion";
  const clozeContent = currentItem?.type === "cloze" ? (currentItem.content as ClozeContent) : null;
  const clozeExtra = clozeContent?.extra;
  const isCorrect =
    currentItem !== null &&
    isTypeAnswer &&
    matchesTypeAnswer(typedAnswer, currentItem.content as TypeAnswerContent);
  const suggestedRating = isTypeAnswer ? (isCorrect ? 3 : 1) : null;

  const undoButton =
    lastUndo || pendingMutations > 0 ? (
      <Button variant="ghost" disabled={actionBusy || !liveReady} onClick={() => void handleUndo()}>
        <UndoIcon size={16} aria-hidden="true" />
        Undo
      </Button>
    ) : null;

  const noticeText = notice ? (
    <p role="status" {...uiStyles.mutedText} style={{ fontSize: 14, textAlign: "center" }}>
      {notice}
    </p>
  ) : null;

  return (
    <main
      aria-busy={actionBusy || pendingMutations > 0 || undefined}
      {...style(uiStyles.screen, reviewScreen)}
    >
      <div {...session}>
        {deckId ? <BackButton label="Back" fallback={`/deck/${deckId}`} /> : null}
        <header {...uiStyles.pageHeader}>
          <h1 {...style(deckId ? uiStyles.sectionHeading : uiStyles.displayHeading, truncated)}>
            {deckName ?? "Review"}
          </h1>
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
          <LoadingState label="Preparing your review…" />
        ) : !currentItem ? (
          <EmptyState
            title="All caught up"
            action={
              <>
                <Button variant="outline" onClick={() => setSessionNow(Date.now())}>
                  Check again
                </Button>
                {deckId ? null : (
                  <ButtonLink href="/decks" variant="outline">
                    See your decks
                  </ButtonLink>
                )}
                {undoButton}
              </>
            }
          >
            {completedCount > 0
              ? `You reviewed ${plural(completedCount, "card")} in this session.`
              : "Nothing is due right now."}
            {queue?.nextDueAt
              ? ` Next review ${formatRelativeDue(queue.nextDueAt, sessionNow).toLowerCase()}.`
              : ""}
            {notice ? ` ${notice}` : ""}
          </EmptyState>
        ) : (
          <>
            <article key={currentItem.reviewUnitId} {...card}>
              <div {...cardMeta}>
                <span {...style(uiStyles.labelText, truncated)}>
                  {deckId
                    ? cardTypeLabel(currentItem.type)
                    : currentItem.type === "concept"
                      ? `${currentItem.deckName} · Concept`
                      : currentItem.deckName}
                </span>
                <div {...metaRight}>
                  {currentItem.isNew ? <StateChip state={0} /> : null}
                  {liveReady ? (
                    <Menu.Root>
                      <Menu.Trigger aria-label="Card options" {...iconTrigger}>
                        <MoreVerticalIcon size={18} />
                      </Menu.Trigger>
                      <Menu.Popup side="bottom" align="end">
                        <Menu.Item onClick={() => setInfoFlashcardId(currentItem.flashcardId)}>
                          Card info
                        </Menu.Item>
                        {isMobileEditableType(currentItem.type) ? (
                          <Menu.Item onClick={() => setEditFlashcardId(currentItem.flashcardId)}>
                            Edit card
                          </Menu.Item>
                        ) : null}
                        {currentItem.type === "concept" ? (
                          <Menu.Item onClick={() => void handleFlagVariant()}>
                            Flag exercise
                          </Menu.Item>
                        ) : null}
                        <Menu.Separator />
                        <Menu.Item onClick={() => void handleBury()}>Bury until tomorrow</Menu.Item>
                        <Menu.Item onClick={() => void handleArchiveCurrent()}>
                          Archive card
                        </Menu.Item>
                        <Menu.Item onClick={() => setDeleteFlashcardId(currentItem.flashcardId)}>
                          Delete card
                        </Menu.Item>
                      </Menu.Popup>
                    </Menu.Root>
                  ) : null}
                </div>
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
                          if (currentUnitId) {
                            setTypedEntry({ unitId: currentUnitId, text: event.target.value });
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

            <div {...style(dock, !deckId && tabDock)}>
              <div {...utilityBar}>
                {undoButton ?? <span />}
                {noticeText}
                <Button
                  variant="ghost"
                  align="end"
                  disabled={!liveReady || actionBusy}
                  onClick={() => void handleBury()}
                >
                  Bury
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
                      disabled={!liveReady || actionBusy}
                      onClick={() => handleRate(rating)}
                    >
                      <span style={{ fontSize: 15, fontWeight: 600, lineHeight: "20px" }}>
                        {label}
                      </span>
                      <span {...uiStyles.monoText}>{intervalByRating.get(rating) ?? "…"}</span>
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

      <CardFormDialog
        editCard={
          editCardDoc
            ? {
                id: editCardDoc.id,
                version: editCardDoc.version,
                type: editCardDoc.type,
                content: editCardDoc.content,
                tags: editCardDoc.tags,
              }
            : null
        }
        open={editFlashcardId !== null && Boolean(editCardDoc)}
        onOpenChange={(next) => {
          if (!next) setEditFlashcardId(null);
        }}
      />

      <DeleteCardDialog
        flashcardId={deleteFlashcardId}
        open={deleteFlashcardId !== null}
        onOpenChange={(next) => {
          if (!next) setDeleteFlashcardId(null);
        }}
        onDeleted={() => {
          if (deleteFlashcardId) hideFlashcardLocally(deleteFlashcardId);
          setNotice("Card deleted.");
        }}
        onArchived={() => {
          if (deleteFlashcardId) hideFlashcardLocally(deleteFlashcardId);
          setNotice("Card archived.");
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
