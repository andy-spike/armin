import type { ReactNode } from "react";
import { Dialog } from "one/ui";
import { uiStyles } from "../lib/theme";

export function AppDialog({
  open,
  onOpenChange,
  children,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} presentation="adaptive">
      <Dialog.Viewport>
        <Dialog.Backdrop {...uiStyles.dialogBackdrop} />
        <Dialog.Popup {...uiStyles.dialogPopup}>{children}</Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Root>
  );
}
