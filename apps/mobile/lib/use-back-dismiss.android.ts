import { useEffect, useEffectEvent } from "react";
import { addAndroidBackHandler } from "one/android/back";

export function useBackDismiss(open: boolean, onDismiss: () => void) {
  const dismiss = useEffectEvent(onDismiss);

  useEffect(() => {
    if (!open) return;
    return addAndroidBackHandler(() => dismiss());
  }, [open]);
}
