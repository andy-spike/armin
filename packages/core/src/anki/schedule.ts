import {
  createScheduler,
  fsrsFieldsToMs,
  newReviewUnitFields,
  scheduleNext,
  State,
  type FsrsFields,
  type Grade,
  type SchedulerParams,
} from "../scheduler";
import { PRESET_VALUES } from "../scheduling-presets";
import type { AnkiCard, AnkiReview, ImportReviewLog, ImportReviewUnit } from "./types";

const DAY_MS = 86_400_000;

const schedulerParams: SchedulerParams = {
  requestRetention: PRESET_VALUES.balanced.requestRetention,
  maximumInterval: PRESET_VALUES.balanced.maximumInterval,
  enableFuzz: false,
  enableShortTerm: PRESET_VALUES.balanced.enableShortTerm,
  learningSteps: PRESET_VALUES.balanced.learningSteps,
  relearningSteps: PRESET_VALUES.balanced.relearningSteps,
  weights: null,
};

const scheduler = createScheduler(schedulerParams);

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function difficultyFromEase(factor: number) {
  if (!factor) return 5;
  const ease = clamp(factor, 1300, 3500);
  return ease >= 2500 ? 5 - ((ease - 2500) / 1000) * 4 : 5 + ((2500 - ease) / 1200) * 5;
}

function memoryState(data: string) {
  if (!data) return null;
  try {
    const parsed = JSON.parse(data) as { s?: unknown; d?: unknown };
    if (
      typeof parsed.s === "number" &&
      typeof parsed.d === "number" &&
      Number.isFinite(parsed.s) &&
      Number.isFinite(parsed.d) &&
      parsed.s > 0
    ) {
      return { stability: parsed.s, difficulty: clamp(parsed.d, 1, 10) };
    }
  } catch {}
  return null;
}

export function ankiDueMs(card: AnkiCard, createdAt: number) {
  const inSeconds =
    card.queue === 1 ||
    card.queue === 4 ||
    (card.queue < 0 && (card.type === 1 || card.type === 3) && card.due > 1_000_000_000);
  return inSeconds ? card.due * 1000 : (createdAt + card.due * 86_400) * 1000;
}

type Replay = { state: FsrsFields; logs: ImportReviewLog[] };

function replay(reviews: AnkiReview[], cardId: string): Replay | null {
  const usable = reviews
    .filter(
      (review) => review.ease >= 1 && review.ease <= 4 && review.type !== 4 && review.type !== 5,
    )
    .sort((a, b) => a.id - b.id);
  if (usable.length === 0) return null;
  const logs: ImportReviewLog[] = [];
  try {
    let current = newReviewUnitFields(new Date(usable[0].id));
    for (const review of usable) {
      const before = fsrsFieldsToMs(current);
      const { card: next } = scheduleNext(
        scheduler,
        schedulerParams,
        before,
        review.id,
        review.ease as Grade,
        cardId,
      );
      logs.push({
        rating: review.ease,
        review: review.id,
        before,
        after: fsrsFieldsToMs(next),
      });
      current = next;
    }
    return { state: current, logs };
  } catch {
    return null;
  }
}

export function scheduleCard(
  card: AnkiCard,
  reviews: AnkiReview[],
  createdAt: number,
): Pick<ImportReviewUnit, "schedule" | "logs"> {
  if (card.type === 0 || card.type > 3) return { schedule: null, logs: [] };
  if (!Number.isFinite(new Date(ankiDueMs(card, createdAt)).getTime()))
    return { schedule: null, logs: [] };

  const history = replay(reviews, card.id);
  const memory = memoryState(card.data);
  const due = ankiDueMs(card, createdAt);
  const state: State =
    card.type === 1 ? State.Learning : card.type === 3 ? State.Relearning : State.Review;
  const intervalDays = Number.isFinite(card.ivl) && card.ivl > 0 ? card.ivl : 0;
  const lastReview =
    history?.logs[history.logs.length - 1].review ??
    (card.type === 2 || card.type === 3
      ? Math.min(Math.max(0, due - Math.max(intervalDays, 1) * DAY_MS), Date.now())
      : null);

  const base = history
    ? history.state
    : {
        ...newReviewUnitFields(new Date(due)),
        stability: Math.max(intervalDays, 0.1),
        difficulty: difficultyFromEase(card.factor),
      };

  const rawStability = memory?.stability ?? base.stability;
  const rawDifficulty = memory?.difficulty ?? base.difficulty;
  const stability = Number.isFinite(rawStability) ? Math.max(rawStability, 0.1) : 0.1;
  const difficulty = Number.isFinite(rawDifficulty) ? clamp(rawDifficulty, 1, 10) : 5;
  const elapsedDays = Number.isFinite(base.elapsedDays) ? Math.max(0, base.elapsedDays) : 0;
  const scheduledDays = Number.isFinite(intervalDays) ? Math.max(0, intervalDays) : 0;

  const schedule = {
    ...base,
    state,
    due: new Date(due),
    stability,
    difficulty,
    elapsedDays,
    scheduledDays,
    reps: card.reps,
    lapses: card.lapses,
    learningSteps: history && history.state.state === state ? history.state.learningSteps : 0,
    lastReview: lastReview === null ? null : new Date(lastReview),
  };
  return {
    schedule: fsrsFieldsToMs(schedule),
    logs: history?.logs ?? [],
  };
}
