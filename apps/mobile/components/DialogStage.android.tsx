import { Fragment, type ReactNode } from "react";
import { useOpenDialogs } from "../lib/dialog-layer";
import { tokens } from "../lib/theme";

export function DialogStage({ children }: { children: ReactNode }) {
  const dialogs = useOpenDialogs();

  return (
    <>
      <div
        aria-hidden={dialogs.length > 0}
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          backgroundColor: tokens.bg,
          pointerEvents: dialogs.length > 0 ? "none" : "auto",
        }}
      >
        {children}
      </div>
      {dialogs.map((dialog) => (
        <Fragment key={dialog.id}>{dialog.content}</Fragment>
      ))}
    </>
  );
}
