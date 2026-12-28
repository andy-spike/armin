import { dateChrono, defineScheduler, Rating, State, type Grade } from "ts-fsrs";
import {
  schedulerDesiredRetentionMiddleware,
  schedulerFuzzingMiddleware,
  schedulerLearningStepsMiddleware,
  schedulerMaximumIntervalMiddleware,
  schedulerMonotonicIntervalMiddleware,
  schedulerScheduledDaysMiddleware,
  schedulerStatsMiddleware,
  type StepUnit,
} from "ts-fsrs/middlewares";
import {
  checkFSRS6Parameters,
  clipFSRS6Parameters,
  FSRS6Model,
  migrateFSRS6Parameters,
} from "ts-fsrs/models/fsrs-6";

export const PENDING_DUE = new Date("2099-01-01T00:00:00.000Z");

export type FsrsFields = {
  due: Date;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningSteps: number;
  reps: number;
  lapses: number;
  state: number;
  lastReview: Date | null;
};

export type FsrsFieldsMs = Omit<FsrsFields, "due" | "lastReview"> & {
  due: number;
  lastReview: number | null;
};

export type ScheduledReviewLog = {
  rating: Grade;
  state: State;
  due: Date;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  lastElapsedDays: number;
  scheduledDays: number;
  learningSteps: number;
  review: Date;
};

export type ScheduleOutcome = {
  card: FsrsFields;
  log: ScheduledReviewLog;
};

const MAX_STEP_COUNT = 10;
const MAX_STEP_MINUTES = 365 * 24 * 60;
const STEP_RE = /^[1-9]\d*[mhd]$/;

function parseSteps(csv: string): StepUnit[] {
  const steps: StepUnit[] = [];
  for (const raw of csv.split(",")) {
    if (steps.length >= MAX_STEP_COUNT) break;
    const step = raw.trim();
    if (!STEP_RE.test(step)) continue;
    const unit = step.slice(-1) as "m" | "h" | "d";
    const value = Number(step.slice(0, -1));
    if (!Number.isSafeInteger(value)) continue;
    const minutes = value * (unit === "m" ? 1 : unit === "h" ? 60 : 1440);
    if (!Number.isFinite(minutes) || minutes > MAX_STEP_MINUTES) continue;
    steps.push(step as StepUnit);
  }
  return steps;
}

export function stepCount(csv: string): number {
  return parseSteps(csv).length;
}

export type SchedulerParams = {
  requestRetention: number;
  maximumInterval: number;
  enableFuzz: boolean;
  enableShortTerm: boolean;
  learningSteps: string;
  relearningSteps: string;
  weights: string | null;
};

const fsrsSchedulerDefinition = defineScheduler({
  model: FSRS6Model,
  chrono: dateChrono,
}).use(
  schedulerDesiredRetentionMiddleware,
  schedulerFuzzingMiddleware,
  schedulerStatsMiddleware,
  schedulerScheduledDaysMiddleware,
  schedulerLearningStepsMiddleware,
  schedulerMaximumIntervalMiddleware,
  schedulerMonotonicIntervalMiddleware,
);

export type Scheduler = ReturnType<typeof fsrsSchedulerDefinition.create>;
type SchedulerCardInput = Parameters<Scheduler["review"]>[0]["card"];
type SchedulerCardOutput = ReturnType<Scheduler["review"]>["card"];
type SchedulerRevlogOutput = ReturnType<Scheduler["review"]>["revlog"];
type OutcomeSource = {
  card: SchedulerCardOutput;
  revlog: SchedulerRevlogOutput;
};

export function checkFsrsWeights(weights: readonly number[]): boolean {
  if (!Array.isArray(weights)) return false;
  if (weights.length !== 17 && weights.length !== 19 && weights.length !== 21) return false;
  if (weights.some((value) => typeof value !== "number" || !Number.isFinite(value))) return false;
  try {
    const migrated = migrateFSRS6Parameters(weights);
    checkFSRS6Parameters(clipFSRS6Parameters(migrated));
    return true;
  } catch {
    return false;
  }
}

function parseWeights(
  raw: string | null,
  relearningStepsCount: number,
  enableShortTerm: boolean,
): number[] {
  if (!raw) {
    return clipFSRS6Parameters(migrateFSRS6Parameters(), relearningStepsCount, enableShortTerm);
  }
  const parsed = JSON.parse(raw) as unknown;
  if (!Array.isArray(parsed) || !checkFsrsWeights(parsed)) {
    throw new Error("Invalid FSRS weights.");
  }
  return clipFSRS6Parameters(migrateFSRS6Parameters(parsed), relearningStepsCount, enableShortTerm);
}

export function createScheduler(params: SchedulerParams): Scheduler {
  const learningSteps = parseSteps(params.learningSteps);
  const relearningSteps = parseSteps(params.relearningSteps);
  return fsrsSchedulerDefinition.create({
    config: {
      fractionalDays: false,
      weights: parseWeights(params.weights, relearningSteps.length, params.enableShortTerm),
      enableShortTerm: params.enableShortTerm,
      numRelearningSteps: relearningSteps.length,
      desiredRetention: params.requestRetention,
      learningSteps,
      relearningSteps,
      graduatingInterval: 1,
      allowModelOverride: false,
      enableFuzz: params.enableFuzz,
      maximumInterval: params.maximumInterval,
      clearStatsOnForget: true,
    },
  });
}

const emptyScheduler = createScheduler({
  requestRetention: 0.9,
  maximumInterval: 36500,
  enableFuzz: false,
  enableShortTerm: true,
  learningSteps: "",
  relearningSteps: "",
  weights: null,
});

function normalizeState(value: number): State {
  return value === State.Learning || value === State.Review || value === State.Relearning
    ? value
    : State.New;
}

type FsrsCardOptions = {
  cardId?: string;
  now?: Date;
  learningStepsCount?: number;
  relearningStepsCount?: number;
};

export function toFsrsCard(row: FsrsFields, options?: FsrsCardOptions): SchedulerCardInput {
  const state = normalizeState(row.state);
  const safeNow = options?.now && Number.isFinite(options.now.getTime()) ? options.now : new Date();
  const dueAt = Number.isFinite(row.due.getTime()) ? row.due : safeNow;
  const rawLastReview =
    row.lastReview && Number.isFinite(row.lastReview.getTime()) ? row.lastReview : null;
  const clampedLastReview =
    rawLastReview && rawLastReview.getTime() > safeNow.getTime() ? safeNow : rawLastReview;
  const lastReviewAt = state === State.New ? clampedLastReview : (clampedLastReview ?? safeNow);
  const stability =
    state !== State.New
      ? Number.isFinite(row.stability) && row.stability > 0
        ? row.stability
        : 0.01
      : Number.isFinite(row.stability)
        ? row.stability
        : 0;
  const difficulty =
    state !== State.New
      ? Number.isFinite(row.difficulty) && row.difficulty >= 1 && row.difficulty <= 10
        ? row.difficulty
        : Math.min(
            10,
            Math.max(1, Number.isFinite(row.difficulty) && row.difficulty > 0 ? row.difficulty : 5),
          )
      : Number.isFinite(row.difficulty)
        ? row.difficulty
        : 0;
  let learningStep = Number.isFinite(row.learningSteps)
    ? Math.max(0, Math.floor(row.learningSteps))
    : 0;
  if (state === State.Learning) {
    learningStep =
      options?.learningStepsCount !== undefined && options.learningStepsCount > 0
        ? Math.min(learningStep, options.learningStepsCount - 1)
        : 0;
  } else if (state === State.Relearning) {
    learningStep =
      options?.relearningStepsCount !== undefined && options.relearningStepsCount > 0
        ? Math.min(learningStep, options.relearningStepsCount - 1)
        : 0;
  } else {
    learningStep = 0;
  }
  const scheduledDays =
    Number.isFinite(row.scheduledDays) && row.scheduledDays >= 0 ? row.scheduledDays : 0;
  const reps = Number.isFinite(row.reps) ? Math.max(0, Math.floor(row.reps)) : 0;
  const lapses = Number.isFinite(row.lapses) ? Math.max(0, Math.floor(row.lapses)) : 0;
  const scheduleStatus =
    state === State.New ? "new" : state === State.Review ? "review" : "learning";
  return {
    stability,
    difficulty,
    dueAt,
    lastReviewAt,
    state,
    scheduleStatus,
    cardId: options?.cardId ?? "0",
    reps,
    lapses,
    scheduledDays,
    learningStep,
  };
}

export function fromFsrsCard(card: SchedulerCardOutput, elapsedDays = 0): FsrsFields {
  return {
    due: card.dueAt,
    stability: card.stability,
    difficulty: card.difficulty,
    elapsedDays: Number.isFinite(elapsedDays) ? Math.max(0, Math.floor(elapsedDays)) : 0,
    scheduledDays: card.scheduledDays,
    learningSteps: card.learningStep,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    lastReview: card.lastReviewAt ?? null,
  };
}

export function newReviewUnitFields(now: Date = new Date()): FsrsFields {
  return fromFsrsCard(emptyScheduler.newCard({ now, cardId: "0" }));
}

export function pendingReviewUnitFields(): FsrsFields {
  return {
    due: PENDING_DUE,
    stability: 0,
    difficulty: 0,
    elapsedDays: 0,
    scheduledDays: 0,
    learningSteps: 0,
    reps: 0,
    lapses: 0,
    state: State.New,
    lastReview: null,
  };
}

export function isPendingSchedule(reviewUnit: {
  due: Date | number;
  lastReview: Date | number | null;
  reps: number;
}): boolean {
  const due = typeof reviewUnit.due === "number" ? reviewUnit.due : reviewUnit.due.getTime();
  return reviewUnit.reps === 0 && reviewUnit.lastReview == null && due >= PENDING_DUE.getTime();
}

export function fsrsFieldsFromMs(row: FsrsFieldsMs): FsrsFields {
  return {
    ...row,
    due: new Date(row.due),
    lastReview: row.lastReview == null ? null : new Date(row.lastReview),
  };
}

export function fsrsFieldsToMs(row: FsrsFields): FsrsFieldsMs {
  return {
    due: row.due.getTime(),
    stability: row.stability,
    difficulty: row.difficulty,
    elapsedDays: row.elapsedDays,
    scheduledDays: row.scheduledDays,
    learningSteps: row.learningSteps,
    reps: row.reps,
    lapses: row.lapses,
    state: row.state,
    lastReview: row.lastReview == null ? null : row.lastReview.getTime(),
  };
}

export function pickFsrsFieldsMs(row: FsrsFieldsMs): FsrsFieldsMs {
  return {
    due: row.due,
    stability: row.stability,
    difficulty: row.difficulty,
    elapsedDays: row.elapsedDays,
    scheduledDays: row.scheduledDays,
    learningSteps: row.learningSteps,
    reps: row.reps,
    lapses: row.lapses,
    state: row.state,
    lastReview: row.lastReview,
  };
}

export function safeReviewNow(row: { lastReview: number | null }, now: number): number {
  const lastReview =
    row.lastReview != null && Number.isFinite(row.lastReview) ? row.lastReview : null;
  const base = Number.isFinite(now) ? now : (lastReview ?? Date.now());
  return lastReview != null ? Math.max(base, lastReview) : base;
}

type StepParams = Pick<SchedulerParams, "learningSteps" | "relearningSteps">;

function finiteDate(date: Date, fallback: number): Date {
  return Number.isFinite(date.getTime()) ? date : new Date(fallback);
}

function elapsedDaysFor(row: FsrsFieldsMs, effectiveNow: number): number {
  if (row.state === State.New || row.lastReview == null || !Number.isFinite(row.lastReview)) {
    return 0;
  }
  const last = new Date(row.lastReview);
  const current = new Date(effectiveNow);
  if (!Number.isFinite(last.getTime()) || !Number.isFinite(current.getTime())) return 0;
  const lastDay = Date.UTC(last.getUTCFullYear(), last.getUTCMonth(), last.getUTCDate());
  const currentDay = Date.UTC(
    current.getUTCFullYear(),
    current.getUTCMonth(),
    current.getUTCDate(),
  );
  return Math.max(0, Math.floor((currentDay - lastDay) / 86_400_000));
}

function outcomeFromResult(
  result: OutcomeSource,
  unit: FsrsFieldsMs,
  effectiveNow: number,
): ScheduleOutcome {
  const elapsedDays = elapsedDaysFor(unit, effectiveNow);
  const card = fromFsrsCard(result.card, elapsedDays);
  const lastReview = card.lastReview == null ? null : finiteDate(card.lastReview, effectiveNow);
  return {
    card: {
      ...card,
      due: finiteDate(card.due, effectiveNow),
      lastReview,
    },
    log: {
      rating: result.revlog.rating,
      state: result.revlog.state,
      due: finiteDate(result.revlog.dueAt, effectiveNow),
      stability: result.revlog.stability,
      difficulty: result.revlog.difficulty,
      elapsedDays,
      lastElapsedDays: Number.isFinite(unit.elapsedDays) ? unit.elapsedDays : 0,
      scheduledDays: result.revlog.scheduledDays,
      learningSteps: result.revlog.learningStep,
      review: finiteDate(result.revlog.reviewTime, effectiveNow),
    },
  };
}

function cardForSchedule(
  unit: FsrsFieldsMs,
  params: StepParams,
  cardId: string | undefined,
  now: Date,
) {
  return toFsrsCard(fsrsFieldsFromMs(unit), {
    cardId: cardId ?? "0",
    now,
    learningStepsCount: stepCount(params.learningSteps),
    relearningStepsCount: stepCount(params.relearningSteps),
  });
}

export function scheduleNext(
  scheduler: Scheduler,
  params: StepParams,
  unit: FsrsFieldsMs,
  now: number,
  rating: Grade,
  cardId?: string,
): ScheduleOutcome {
  const effectiveNow = safeReviewNow(unit, now);
  const date = new Date(effectiveNow);
  const card = cardForSchedule(unit, params, cardId, date);
  const result = scheduler.review({ card, grade: rating, now: date });
  return outcomeFromResult(result, unit, effectiveNow);
}

export function scheduleRepeat(
  scheduler: Scheduler,
  params: StepParams,
  unit: FsrsFieldsMs,
  now: number,
  cardId?: string,
): Record<Grade, ScheduleOutcome> {
  const effectiveNow = safeReviewNow(unit, now);
  const date = new Date(effectiveNow);
  const card = cardForSchedule(unit, params, cardId, date);
  const outcomes = {} as Record<Grade, ScheduleOutcome>;
  for (const item of scheduler.preview({ card, now: date })) {
    outcomes[item.grade] = outcomeFromResult(item, unit, effectiveNow);
  }
  return outcomes;
}

export function retrievabilityAt(
  row: FsrsFieldsMs,
  now: number,
  scheduler: Scheduler,
): number | null {
  if (row.state === State.New || row.lastReview == null || !Number.isFinite(row.lastReview)) {
    return null;
  }
  const effectiveNow = safeReviewNow(row, now);
  const elapsedDays = Math.max(0, Math.floor((effectiveNow - row.lastReview) / 86_400_000));
  const stability = Number.isFinite(row.stability) && row.stability > 0 ? row.stability : 0.01;
  const difficulty =
    Number.isFinite(row.difficulty) && row.difficulty >= 1 && row.difficulty <= 10
      ? row.difficulty
      : Math.min(
          10,
          Math.max(1, Number.isFinite(row.difficulty) && row.difficulty > 0 ? row.difficulty : 5),
        );
  return scheduler.model.forgettingCurve({ stability, difficulty }, elapsedDays);
}

export function isPrereqSecured(
  reviewUnit: { state: number; stability: number },
  stabilityFloor: number,
): boolean {
  return reviewUnit.state === State.Review && reviewUnit.stability >= stabilityFloor;
}

export { State, Rating };
export type { Grade };
