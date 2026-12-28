import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMutation, useMutationState } from "@tanstack/react-query";
import { ConvexError } from "convex/values";
import {
  initialReviewSession,
  missingFromQueue,
  reduceReviewSession,
  type BuriedUnit,
  type HistoryEntry,
  type ReviewSessionEvent,
  type SessionCard,
  type SessionRateResult,
  type SessionUndoResult,
} from "@armin/core/review-session";
import { errorMessage, StaleError } from "@/lib/armin-client";
import type { Grade, UiReviewUnit } from "@/types/view-models";

type Submission = {
  turnId: string;
  card: SessionCard<UiReviewUnit>;
  rating: Grade;
  requestId: string;
  sessionEpoch: number;
};

type BuryOutcome = { status: "ok"; units: BuriedUnit[] } | { status: "stale"; message: string };

type Operation = "idle" | "undoing" | "burying";

const RETRY_DELAYS_MS = [500, 1_000, 2_000, 5_000];

const SAVE_ANSWER = ["review", "save-answer"];

export function useReviewSession({
  queue,
  ready,
  allowNewCards,
  repeatAgainOffset,
  resetKey,
  online,
  loadPreview,
  onRate,
  onUndo,
  onBury,
  onUnlocked,
}: {
  queue: UiReviewUnit[];
  ready: boolean;
  allowNewCards: boolean;
  repeatAgainOffset?: number;
  resetKey?: string;
  online: boolean;
  loadPreview: (reviewUnitId: string) => Promise<unknown>;
  onRate: (card: UiReviewUnit, rating: Grade, requestId: string) => Promise<SessionRateResult>;
  onUndo?: (entry: HistoryEntry, requestId: string) => Promise<SessionUndoResult>;
  onBury?: (flashcardId: string, requestId: string) => Promise<BuryOutcome>;
  onUnlocked?: (count: number) => void;
}) {
  const [state, setState] = useState(initialReviewSession<UiReviewUnit>);
  const stateRef = useRef(state);
  const [sessionEpoch, setSessionEpoch] = useState(0);
  const sessionEpochRef = useRef(sessionEpoch);
  const dispatch = useCallback((event: ReviewSessionEvent<UiReviewUnit>) => {
    stateRef.current = reduceReviewSession(stateRef.current, event);
    setState(stateRef.current);
  }, []);

  const unsavedRef = useRef(new Map<string, number>());
  const [saving, setSaving] = useState(0);
  const [anyUnsaved, setAnyUnsaved] = useState(false);
  const currentUnsavedCount = () => {
    let count = 0;
    for (const epoch of unsavedRef.current.values()) {
      if (epoch === sessionEpochRef.current) count += 1;
    }
    return count;
  };
  const syncUnsaved = () => {
    setSaving(currentUnsavedCount());
    setAnyUnsaved(unsavedRef.current.size > 0);
  };
  const drainWaitersRef = useRef<(() => void)[]>([]);
  const operationRef = useRef<Operation>("idle");
  const [operation, setOperation] = useState<Operation>("idle");
  const beginOperation = (next: Exclude<Operation, "idle">) => {
    if (operationRef.current !== "idle") return false;
    operationRef.current = next;
    setOperation(next);
    return true;
  };
  const endOperation = () => {
    operationRef.current = "idle";
    setOperation("idle");
  };
  const missingCheckedRef = useRef(new Set<string>());
  const removingRef = useRef(new Set<string>());
  const onRateRef = useRef(onRate);
  const loadPreviewRef = useRef(loadPreview);
  const onUnlockedRef = useRef(onUnlocked);
  useLayoutEffect(() => {
    stateRef.current = state;
    sessionEpochRef.current = sessionEpoch;
    onRateRef.current = onRate;
    loadPreviewRef.current = loadPreview;
    onUnlockedRef.current = onUnlocked;
  });

  const cards = ready ? state.cards : [];
  const card = cards[state.index];

  const saveAnswer = useMutation({
    mutationKey: SAVE_ANSWER,
    scope: { id: SAVE_ANSWER.join(":") },
    networkMode: "always",
    retry: (failureCount, error) => {
      if (error instanceof ConvexError || error instanceof StaleError) return false;
      if (typeof navigator !== "undefined" && !navigator.onLine) return true;
      return failureCount < 10;
    },
    retryDelay: (failures) => RETRY_DELAYS_MS[Math.min(failures, RETRY_DELAYS_MS.length) - 1]!,
    mutationFn: (submission: Submission) =>
      onRateRef.current(submission.card, submission.rating, submission.requestId),
    onSuccess: (result, submission) => {
      if (submission.sessionEpoch !== sessionEpochRef.current) return;
      if (result.status !== "ok") {
        dispatch({ type: "rejected", reviewUnitId: submission.card.id, message: result.message });
        return;
      }
      dispatch({
        type: "saved",
        turnId: submission.turnId,
        reviewUnitId: submission.card.id,
        reviewLogId: result.reviewLogId,
        version: result.version,
      });
      const unlocked = result.unlockedFlashcardIds ?? [];
      if (unlocked.length === 0) return;
      dispatch({ type: "unlocked", flashcardIds: unlocked });
      onUnlockedRef.current?.(unlocked.length);
    },
    onError: (error, submission) => {
      if (submission.sessionEpoch !== sessionEpochRef.current) return;
      dispatch({
        type: "rejected",
        reviewUnitId: submission.card.id,
        message: errorMessage(error),
      });
    },
    onSettled: (_result, _error, submission) => {
      unsavedRef.current.delete(`${submission.sessionEpoch}:${submission.turnId}`);
      const currentCount = currentUnsavedCount();
      setSaving(currentCount);
      setAnyUnsaved(unsavedRef.current.size > 0);
      if (currentCount > 0) return;
      const waiters = drainWaitersRef.current;
      drainWaitersRef.current = [];
      for (const resolve of waiters) resolve();
    },
  });
  const saveFailing = useMutationState({
    filters: { mutationKey: SAVE_ANSWER, status: "pending" },
    select: (mutation) =>
      mutation.state.failureCount > 0 &&
      (mutation.state.variables as Submission | undefined)?.sessionEpoch === sessionEpoch,
  }).some(Boolean);

  const whenSaved = () =>
    currentUnsavedCount() === 0
      ? Promise.resolve()
      : new Promise<void>((resolve) => drainWaitersRef.current.push(resolve));

  const rate = (grade: Grade) => {
    if (!card || card.reviewed || operationRef.current !== "idle" || state.stale || !online)
      return false;
    const epoch = sessionEpochRef.current;
    const key = `${epoch}:${card.turnId}`;
    if (unsavedRef.current.has(key)) return false;
    const requestId = crypto.randomUUID();
    unsavedRef.current.set(key, epoch);
    syncUnsaved();
    dispatch({ type: "rated", grade, requestId, repeatAgainOffset });
    saveAnswer.mutate({
      turnId: card.turnId,
      card,
      rating: grade,
      requestId,
      sessionEpoch: epoch,
    });
    return true;
  };

  const undoLast = async () => {
    if (!onUndo || !online) return false;
    if (stateRef.current.history.length === 0 && currentUnsavedCount() === 0) return false;
    if (!beginOperation("undoing")) return false;
    const epoch = sessionEpochRef.current;
    dispatch({ type: "notice", message: null });
    try {
      await whenSaved();
      if (epoch !== sessionEpochRef.current) return false;
      const last = stateRef.current.history.at(-1);
      if (!last) return false;
      const requestId =
        last.kind === "review" ? `undo:${last.reviewLogId}` : `undo:bury:${last.turnId}`;
      const result = await onUndo(last, requestId);
      if (epoch !== sessionEpochRef.current) return false;
      dispatch({ type: "undone", entry: last, result });
      return result.status === "ok" && last.kind === "review";
    } catch {
      if (epoch === sessionEpochRef.current) {
        dispatch({
          type: "notice",
          message: "Couldn't undo. Check your connection and try again.",
        });
      }
      return false;
    } finally {
      endOperation();
    }
  };

  const bury = async () => {
    if (!card || !onBury || !online) return;
    if (!beginOperation("burying")) return;
    const epoch = sessionEpochRef.current;
    dispatch({ type: "notice", message: null });
    try {
      await whenSaved();
      if (epoch !== sessionEpochRef.current) return;
      const result = await onBury(card.flashcardId, crypto.randomUUID());
      if (epoch !== sessionEpochRef.current) return;
      dispatch(
        result.status === "ok"
          ? {
              type: "buried",
              turnId: card.turnId,
              flashcardId: card.flashcardId,
              units: result.units,
            }
          : { type: "buryRejected", flashcardId: card.flashcardId, message: result.message },
      );
    } catch {
      if (epoch === sessionEpochRef.current) {
        dispatch({
          type: "notice",
          message: "Couldn't bury this card. Check your connection and try again.",
        });
      }
    } finally {
      endOperation();
    }
  };

  useEffect(() => {
    if (!anyUnsaved) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [anyUnsaved]);

  const [sessionKey, setSessionKey] = useState(resetKey);
  if (resetKey !== sessionKey) {
    setSessionKey(resetKey);
    setSessionEpoch(sessionEpoch + 1);
    setState(initialReviewSession());
    setSaving(0);
  }
  useLayoutEffect(() => {
    missingCheckedRef.current.clear();
  }, [resetKey]);

  useEffect(() => {
    if (!ready || saving > 0 || operation !== "idle") return;
    const epoch = sessionEpochRef.current;
    dispatch({ type: "queue", incoming: queue, allowNewCards });
    const incomingIds = new Set(queue.map((c) => c.id));
    for (const id of missingCheckedRef.current) {
      if (incomingIds.has(id)) missingCheckedRef.current.delete(id);
    }
    const unchecked = missingFromQueue(stateRef.current.cards, queue).filter(
      (c) => !missingCheckedRef.current.has(c.id) && !removingRef.current.has(c.id),
    );
    if (unchecked.length === 0) return;
    let cancelled = false;
    void Promise.all(
      unchecked.map(async (missing) => {
        try {
          const preview = await loadPreviewRef.current(missing.id);
          return { id: missing.id, deleted: preview === null, checked: true };
        } catch {
          return { id: missing.id, deleted: false, checked: false };
        }
      }),
    ).then((checked) => {
      if (cancelled || epoch !== sessionEpochRef.current) return;
      for (const c of checked) {
        if (c.checked) missingCheckedRef.current.add(c.id);
      }
      const deleted = checked.filter((c) => c.deleted).map((c) => c.id);
      if (deleted.length === 0) return;
      dispatch({
        type: "removed",
        reviewUnitIds: deleted,
        notice: "This card was deleted in another tab. It was removed from the session.",
      });
    });
    return () => {
      cancelled = true;
    };
  }, [ready, queue, saving, operation, allowNewCards, dispatch, resetKey]);

  return {
    cards,
    card,
    index: state.index,
    roundStart: ready ? state.roundStart : 0,
    waiting: ready ? state.waiting : [],
    joined: ready ? state.joined : 0,
    unlockedLater:
      ready &&
      state.unlocked.filter((id) => !state.seen.includes(id)).length >
        new Set(state.waiting.map((c) => c.flashcardId)).size,
    continueRound: () => {
      if (operationRef.current === "idle") dispatch({ type: "continue" });
    },
    history: state.history,
    stale: state.stale,
    notice: state.notice,
    saving,
    saveFailing,
    undoing: operation === "undoing",
    burying: operation === "burying",
    rate,
    undoLast,
    bury,
    acceptStale: () => dispatch({ type: "acceptStale" }),
    replace: (turnId: string, version: number) => dispatch({ type: "replaced", turnId, version }),
    step: (delta: -1 | 1) => {
      if (operationRef.current === "idle") dispatch({ type: "step", delta });
    },
    remove: (reviewUnitId: string) => dispatch({ type: "removed", reviewUnitIds: [reviewUnitId] }),
    removeFlashcard: async (flashcardId: string, change: () => Promise<unknown>) => {
      const epoch = sessionEpochRef.current;
      const ids = stateRef.current.cards
        .filter((c) => c.flashcardId === flashcardId)
        .map((c) => c.id);
      for (const id of ids) removingRef.current.add(id);
      try {
        await change();
        if (epoch === sessionEpochRef.current) dispatch({ type: "removed", reviewUnitIds: ids });
      } finally {
        for (const id of ids) removingRef.current.delete(id);
      }
    },
  };
}
