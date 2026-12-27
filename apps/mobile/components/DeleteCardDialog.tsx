import { useState } from "react";
import { Dialog } from "one/ui";
import { useMutation, useQuery } from "convex/react";
import { api } from "@armin/backend/api";
import type { Id } from "@armin/backend/types";
import { errorMessage, plural } from "../lib/format";
import { tokens, uiStyles } from "../lib/theme";
import { Button, buttonStyle } from "./Button";

export function DeleteCardDialog({
  flashcardId,
  open,
  onOpenChange,
  onDeleted,
  onArchived,
}: {
  flashcardId: Id<"flashcards"> | null;
  open: boolean;
  onOpenChange: (next: boolean) => void;
  onDeleted?: () => void;
  onArchived?: () => void;
}) {
  const consequences = useQuery(
    api.flashcards.deleteConsequences,
    open && flashcardId ? { flashcardId } : "skip",
  );
  const removeMutation = useMutation(api.flashcards.remove);
  const archiveMutation = useMutation(api.flashcards.setArchived);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    if (!flashcardId || busy) return;
    setBusy(true);
    setError(null);
    try {
      await removeMutation({ flashcardId });
      onDeleted?.();
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  };

  const handleArchive = async () => {
    if (!flashcardId || busy) return;
    setBusy(true);
    setError(null);
    try {
      await archiveMutation({ flashcardId, archived: true });
      onArchived?.();
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} presentation="adaptive">
      <Dialog.Viewport>
        <Dialog.Backdrop {...uiStyles.dialogBackdrop} />
        <Dialog.Popup {...uiStyles.dialogPopup}>
          <Dialog.Title {...uiStyles.sectionHeading}>Delete flashcard?</Dialog.Title>
          <Dialog.Description {...uiStyles.mutedText}>
            This permanently removes the card and its review history.
          </Dialog.Description>

          {consequences ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {consequences.reviewLogCount > 0 ? (
                <p {...uiStyles.metaText}>
                  • Deletes {plural(consequences.reviewLogCount, "past review")}.
                </p>
              ) : null}
              {consequences.dependentCount > 0 ? (
                <p {...uiStyles.metaText}>
                  • Unlinks {plural(consequences.dependentCount, "dependent card")} that use this as
                  a prerequisite.
                </p>
              ) : null}
            </div>
          ) : null}

          {error ? (
            <p role="alert" {...uiStyles.errorText}>
              {error}
            </p>
          ) : null}

          <div {...uiStyles.dialogActions} style={{ flexWrap: "wrap" }}>
            <Dialog.Close {...buttonStyle("outline")}>Cancel</Dialog.Close>
            <Button variant="outline" disabled={busy} onClick={() => void handleArchive()}>
              Archive instead
            </Button>
            <Button variant="outline" busy={busy} onClick={() => void handleDelete()}>
              <span style={{ color: tokens.danger }}>Delete</span>
            </Button>
          </div>
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Root>
  );
}
