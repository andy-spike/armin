import { ConvexError } from "convex/values";

export function errorMessage(error: unknown) {
  if (error instanceof ConvexError) {
    const data = error.data as { message?: string } | null;
    if (data?.message) return data.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong.";
}

export function newRequestId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function deviceTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function formatRelativeDue(dueMs: number, nowMs: number) {
  const diff = dueMs - nowMs;
  if (diff <= 0) return "Now";
  const minutes = Math.round(diff / 60_000);
  if (minutes < 60) return `In ${Math.max(1, minutes)}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `In ${hours}h`;
  const days = Math.round(hours / 24);
  return `In ${days}d`;
}

export function plural(count: number, singular: string, many = `${singular}s`) {
  return `${count} ${count === 1 ? singular : many}`;
}

const CARD_TYPE_LABELS: Record<string, string> = {
  basic: "Basic",
  basic_reversed: "Reversed",
  cloze: "Cloze",
  type_answer: "Type answer",
  image_occlusion: "Image occlusion",
  concept: "Concept",
};

export function cardTypeLabel(type: string) {
  return CARD_TYPE_LABELS[type] ?? type;
}

export function stateLabel(state: number) {
  switch (state) {
    case 0:
      return "New";
    case 1:
      return "Learning";
    case 2:
      return "Review";
    case 3:
      return "Relearning";
    default:
      return "Unknown";
  }
}

export function stateTone(state: number, locked?: boolean, archived?: boolean) {
  if (archived) return { bg: "var(--bg-2)", fg: "var(--muted)", label: "Archived" };
  if (locked) return { bg: "var(--bg-2)", fg: "var(--muted)", label: "Locked" };
  switch (state) {
    case 0:
      return { bg: "var(--new-soft)", fg: "var(--new)", label: "New" };
    case 1:
      return { bg: "var(--learning-soft)", fg: "var(--learning)", label: "Learning" };
    case 2:
      return { bg: "var(--review-soft)", fg: "var(--review)", label: "Review" };
    case 3:
      return { bg: "var(--relearning-soft)", fg: "var(--relearning)", label: "Relearning" };
    default:
      return { bg: "var(--bg-2)", fg: "var(--muted)", label: stateLabel(state) };
  }
}
