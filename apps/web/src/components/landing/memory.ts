import { DAY } from "@/components/site/time";
import {
  createScheduler,
  fsrsFieldsToMs,
  newReviewUnitFields,
  scheduleNext,
  type FsrsFieldsMs,
} from "@armin/core/scheduler";
import { PRESET_VALUES } from "@armin/core/scheduling-presets";

export type Memory = FsrsFieldsMs;
export type Rating = 1 | 2 | 3 | 4;

export const GOOD: Rating = 3;

const settings = { ...PRESET_VALUES.balanced, enableFuzz: false, weights: null };
const scheduler = createScheduler(settings);
export const START = 365 * DAY;
const unseen = fsrsFieldsToMs(newReviewUnitFields(new Date(START)));

export const review = (memory: Memory, time: number, rating: Rating) =>
  fsrsFieldsToMs(scheduleNext(scheduler, settings, memory, time, rating).card);

export const learnedOnce = review(unseen, START, GOOD);

export const chanceAfter = (memory: Memory, days: number) =>
  scheduler.model.forgettingCurve(memory, Math.max(0, days));

export const lasts = (memory: Memory) => Math.round((memory.due - memory.lastReview!) / DAY);

export function replay(ratings: Rating[]) {
  return ratings.reduce(
    ({ memory, time }, rating) => {
      const next = review(memory, time, rating);
      return { memory: next, time: next.due };
    },
    { memory: unseen, time: START },
  );
}

export function cycles(amount: number) {
  let memory = learnedOnce;
  let time = START;
  return Array.from({ length: amount }, () => {
    const cycle = { memory, days: lasts(memory) };
    time += cycle.days * DAY;
    memory = review(memory, time, GOOD);
    return cycle;
  });
}
