import { useSyncExternalStore } from "react";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

let now = Date.now();
const requestClocks = new WeakMap<Request, number>();
let timer: ReturnType<typeof setTimeout> | undefined;
let pendingAt: number | null = null;
const listeners = new Set<() => void>();

function advance() {
  timer = undefined;
  pendingAt = null;
  now = Date.now();
  for (const listener of listeners) listener();
}

export const studyClockNow = createIsomorphicFn()
  .server(() => {
    const request = getRequest();
    const known = requestClocks.get(request);
    if (known !== undefined) return known;
    const started = Date.now();
    requestClocks.set(request, started);
    return started;
  })
  .client(() => now);

export function startStudyClock(at: number) {
  now = at;
}

export function scheduleStudyClock(refreshAt: number) {
  if (typeof window === "undefined") return;
  if (pendingAt !== null && pendingAt <= refreshAt) return;
  if (timer) clearTimeout(timer);
  pendingAt = refreshAt;
  const delay = Math.max(1_000, refreshAt - Date.now() + 1_000);
  timer = setTimeout(advance, Math.min(delay, 2 ** 31 - 1));
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && pendingAt !== null && Date.now() >= pendingAt) {
      if (timer) clearTimeout(timer);
      advance();
    }
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useStudyClock() {
  return useSyncExternalStore(subscribe, studyClockNow, studyClockNow);
}
