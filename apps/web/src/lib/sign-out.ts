import { useSyncExternalStore } from "react";
import { resetAnalytics } from "@/lib/analytics";

let signingOut = false;
const signingOutListeners = new Set<() => void>();

function endSession() {
  return fetch("/api/auth/sign-out", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });
}

export function signOutToSignIn() {
  signingOut = true;
  for (const listener of signingOutListeners) listener();
  void Promise.allSettled([endSession(), resetAnalytics()]).then(() =>
    window.location.assign("/sign-in"),
  );
}

export function useSigningOut() {
  return useSyncExternalStore(
    (listener) => {
      signingOutListeners.add(listener);
      return () => signingOutListeners.delete(listener);
    },
    () => signingOut,
    () => false,
  );
}
