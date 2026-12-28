import { checkFsrsWeights } from "@armin/core/scheduler";
import {
  MAX_INTERVAL_MAX,
  MAX_INTERVAL_MIN,
  PER_DAY_LIMIT_MAX,
  RETENTION_MAX,
  RETENTION_MIN,
  STABILITY_FLOOR_MAX,
} from "@armin/core/limits";
import { fail } from "./errors";

export function checkSteps(value: string | null | undefined) {
  if (value == null) return;
  const steps = value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (steps.length > 10) {
    fail("INVALID", "Use at most 10 learning steps.");
  }
  for (const step of steps) {
    if (!/^[1-9]\d*[mhd]$/.test(step)) {
      fail("INVALID", "Steps use whole-number units like 10m, 1h, or 1d separated by commas.");
    }
    const amount = Number(step.slice(0, -1));
    const unit = step.slice(-1);
    const minutes = amount * (unit === "m" ? 1 : unit === "h" ? 60 : 1440);
    if (minutes < 1 || minutes > 365 * 1440) {
      fail("INVALID", "Steps must be between 1 minute and 365 days.");
    }
  }
}

export function checkWeights(value: string | null | undefined) {
  if (value == null) return;
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed) || !checkFsrsWeights(parsed)) throw 0;
  } catch {
    fail("INVALID", "FSRS weights must be a JSON array of 17, 19, or 21 finite numbers.");
  }
}

const inRange = (value: number, min: number, max: number) => value >= min && value <= max;
const isWholeInRange = (value: number, min: number, max: number) =>
  Number.isInteger(value) && inRange(value, min, max);

export function checkRanges(patch: {
  requestRetention?: number | null;
  maximumInterval?: number | null;
  prereqStabilityFloor?: number | null;
  newReviewUnitsPerDay?: number | null;
  reviewsPerDay?: number | null;
}) {
  const { requestRetention, maximumInterval, prereqStabilityFloor } = patch;
  const { newReviewUnitsPerDay, reviewsPerDay } = patch;
  if (requestRetention != null && !inRange(requestRetention, RETENTION_MIN, RETENTION_MAX)) {
    fail(
      "INVALID",
      `Desired retention must be between ${RETENTION_MIN.toFixed(2)} and ${RETENTION_MAX.toFixed(2)}.`,
    );
  }
  if (
    maximumInterval != null &&
    !isWholeInRange(maximumInterval, MAX_INTERVAL_MIN, MAX_INTERVAL_MAX)
  ) {
    fail("INVALID", `Maximum interval must be ${MAX_INTERVAL_MIN}–${MAX_INTERVAL_MAX} days.`);
  }
  if (prereqStabilityFloor != null && !inRange(prereqStabilityFloor, 0, STABILITY_FLOOR_MAX)) {
    fail("INVALID", `Prerequisite stability floor must be 0–${STABILITY_FLOOR_MAX} days.`);
  }
  if (newReviewUnitsPerDay != null && !isWholeInRange(newReviewUnitsPerDay, 0, PER_DAY_LIMIT_MAX)) {
    fail("INVALID", `New review units per day must be 0–${PER_DAY_LIMIT_MAX}.`);
  }
  if (reviewsPerDay != null && !isWholeInRange(reviewsPerDay, 0, PER_DAY_LIMIT_MAX)) {
    fail("INVALID", `Reviews per day must be 0–${PER_DAY_LIMIT_MAX}, or empty for no limit.`);
  }
}
