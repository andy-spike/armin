import { useId, useLayoutEffect, useSyncExternalStore, type ReactNode } from "react";

type LayerDialog = { id: string; content: ReactNode };

const listeners = new Set<() => void>();
let dialogs: readonly LayerDialog[] = [];

function publish(next: readonly LayerDialog[]) {
  dialogs = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useDialogLayer(content: ReactNode) {
  const id = useId();

  useLayoutEffect(() => {
    const open = dialogs.some((dialog) => dialog.id === id);
    if (content) {
      publish(
        open
          ? dialogs.map((dialog) => (dialog.id === id ? { id, content } : dialog))
          : [...dialogs, { id, content }],
      );
    } else if (open) {
      publish(dialogs.filter((dialog) => dialog.id !== id));
    }
  }, [id, content]);

  useLayoutEffect(
    () => () => {
      if (dialogs.some((dialog) => dialog.id === id)) {
        publish(dialogs.filter((dialog) => dialog.id !== id));
      }
    },
    [id],
  );
}

export function useOpenDialogs() {
  return useSyncExternalStore(
    subscribe,
    () => dialogs,
    () => dialogs,
  );
}
