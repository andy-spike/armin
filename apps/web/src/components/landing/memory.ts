import { forgetting_curve } from "ts-fsrs";
import { createScheduler, newReviewUnitFields, toFsrsCard } from "@armin/core/scheduler";
import { PRESET_VALUES } from "@armin/core/scheduling-presets";

export type Memory = ReturnType<typeof toFsrsCard>;
export type Rating = 1 | 2 | 3 | 4;

export const DAY = 86_400_000;
export const GOOD: Rating = 3;

const scheduler = createScheduler({
  ...PRESET_VALUES.balanced,
  enableFuzz: false,
  weights: null,
});

const START = new Date(0);
const unseen = toFsrsCard(newReviewUnitFields(START));

export const review = (memory: Memory, time: number, rating: Rating) =>
  scheduler.next(memory, new Date(time), rating).card;

export const learnedOnce = review(unseen, 0, GOOD);

export const chanceAfter = (memory: Memory, days: number) =>
  forgetting_curve(scheduler.parameters.w, Math.max(0, days), memory.stability);

export const lasts = (memory: Memory) =>
  Math.round((memory.due.getTime() - memory.last_review!.getTime()) / DAY);

export function replay(ratings: Rating[]) {
  return ratings.reduce(
    ({ memory, time }, rating) => {
      const next = review(memory, time, rating);
      return { memory: next, time: next.due.getTime() };
    },
    { memory: unseen, time: 0 },
  );
}

export function cycles(amount: number) {
  let memory = learnedOnce;
  let time = 0;
  return Array.from({ length: amount }, () => {
    const cycle = { memory, days: lasts(memory) };
    time += cycle.days * DAY;
    memory = review(memory, time, GOOD);
    return cycle;
  });
}

export const count = (amount: number, unit: string) =>
  `${amount} ${unit}${amount === 1 ? "" : "s"}`;

export function span(wait: number) {
  if (wait < DAY / 2) return count(Math.round(wait / 60_000), "minute");
  const days = Math.round(wait / DAY);
  if (days < 100) return count(days, "day");
  if (days < 700) return count(Math.round(days / 30.4), "month");
  return `${(days / 365).toFixed(1)} years`;
}
