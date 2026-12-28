import { startTransition, useEffect, useRef, useState } from "react";
import { One } from "one";
import { queryNowBucket } from "./local-cache";

const RESUME_REFRESH_MS = 60_000;

export function useStudyClock() {
  const [now, setNow] = useState(queryNowBucket);
  const nowRef = useRef(now);

  useEffect(() => {
    nowRef.current = now;
  }, [now]);

  useEffect(() => {
    if (typeof One.AppState?.subscribe !== "function") return;
    return One.AppState.subscribe((state) => {
      if (state !== "active") return;
      const next = queryNowBucket();
      if (next - nowRef.current < RESUME_REFRESH_MS) return;
      startTransition(() => setNow(next));
    });
  }, []);

  return [now, setNow] as const;
}
