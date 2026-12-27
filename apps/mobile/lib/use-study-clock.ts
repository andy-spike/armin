import { startTransition, useEffect, useState } from "react";
import { One } from "one";
import { queryNowBucket } from "./local-cache";

const RESUME_REFRESH_MS = 5 * 60_000;

export function useStudyClock() {
  const [now, setNow] = useState(queryNowBucket);

  useEffect(() => {
    if (typeof One.AppState?.subscribe !== "function") return;
    return One.AppState.subscribe((state) => {
      if (state !== "active") return;
      const next = queryNowBucket();
      setNow((prev) => {
        if (next - prev < RESUME_REFRESH_MS) return prev;
        startTransition(() => setNow(next));
        return prev;
      });
    });
  }, []);

  return [now, setNow] as const;
}
