import type { ReactNode } from "react";
import { style, useIsFocused } from "one";
import { Dialog } from "one/ui";
import { useDialogLayer } from "../lib/dialog-layer";
import { tokens, uiStyles } from "../lib/theme";
import { useBackDismiss } from "../lib/use-back-dismiss";

const stage = style({
  position: "absolute",
  inset: 0,
  display: "flex",
  flexDirection: "column",
  justifyContent: "flex-end",
  zIndex: 100,
});

const scrim = style({
  position: "absolute",
  inset: 0,
  padding: 0,
  borderWidth: 0,
  backgroundColor: tokens.scrim,
  animationName: "armin-fade",
  animationDuration: "160ms",
});

const panel = style({
  position: "relative",
  maxWidth: 560,
  maxHeight: "88%",
  marginInline: "auto",
  overflowY: "auto",
  paddingBottom: "calc(24px + env(safe-area-inset-bottom, 0px))",
  borderBottomWidth: 0,
  animationName: { default: "armin-sheet", "reduced-motion": "armin-fade" },
  animationDuration: "220ms",
  animationTimingFunction: "cubic-bezier(0.25, 1, 0.5, 1)",
});

export function AppDialog({
  open,
  onOpenChange,
  children,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  children: ReactNode;
}) {
  const visible = useIsFocused() && open;

  useBackDismiss(visible, () => onOpenChange(false));
  useDialogLayer(
    visible ? (
      <Dialog.Root open onOpenChange={onOpenChange}>
        <div {...stage}>
          <button
            type="button"
            aria-label="Dismiss"
            {...scrim}
            onClick={() => onOpenChange(false)}
          />
          <div role="dialog" aria-modal="true" {...style(uiStyles.dialogPopup, panel)}>
            {children}
          </div>
        </div>
      </Dialog.Root>
    ) : null,
  );

  return null;
}
