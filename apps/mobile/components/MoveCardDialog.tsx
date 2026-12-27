import { useState } from "react";
import { style } from "one";
import { Dialog } from "one/ui";
import { useMutation, useQuery } from "convex/react";
import { api } from "@armin/backend/api";
import type { Id } from "@armin/backend/types";
import { errorMessage, plural } from "../lib/format";
import { tokens, uiStyles } from "../lib/theme";
import { buttonStyle } from "./Button";
import { LoadingState } from "./States";

const deckList = style({
  display: "flex",
  flexDirection: "column",
  maxHeight: "48vh",
  overflowX: "hidden",
  overflowY: "auto",
  borderTopWidth: 1,
  borderTopStyle: "solid",
  borderTopColor: tokens.ui2,
});

const deckOption = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  width: "100%",
  minHeight: 48,
  paddingBlock: 12,
  paddingInline: 4,
  borderWidth: 0,
  borderBottomWidth: 1,
  borderBottomStyle: "solid",
  borderBottomColor: tokens.ui,
  backgroundColor: { default: "transparent", active: tokens.bg2 },
  color: tokens.ink,
  fontSize: 15,
  fontWeight: 500,
  textAlign: "left",
});

export function MoveCardDialog({
  flashcardId,
  currentDeckId,
  open,
  onOpenChange,
  onMoved,
}: {
  flashcardId: Id<"flashcards"> | null;
  currentDeckId: Id<"decks"> | null;
  open: boolean;
  onOpenChange: (next: boolean) => void;
  onMoved?: () => void;
}) {
  const decks = useQuery(api.decks.listNames, open ? {} : "skip");
  const consequences = useQuery(
    api.flashcards.moveConsequences,
    open && flashcardId ? { flashcardId } : "skip",
  );
  const moveMutation = useMutation(api.flashcards.move);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const targets = (decks ?? []).filter((deck) => deck.id !== currentDeckId);

  const handleMove = async (targetDeckId: Id<"decks">) => {
    if (!flashcardId || busy) return;
    setBusy(true);
    setError(null);
    try {
      await moveMutation({ flashcardId, targetDeckId });
      onMoved?.();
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
          <Dialog.Title {...uiStyles.sectionHeading}>Move to deck</Dialog.Title>

          {consequences &&
          (consequences.prerequisiteCount > 0 || consequences.dependentCount > 0) ? (
            <Dialog.Description {...uiStyles.metaText}>
              Moving removes{" "}
              {plural(
                consequences.prerequisiteCount + consequences.dependentCount,
                "prerequisite link",
              )}{" "}
              in the current deck.
            </Dialog.Description>
          ) : null}

          {decks === undefined ? (
            <LoadingState label="Loading decks…" />
          ) : targets.length === 0 ? (
            <p {...uiStyles.mutedText}>Create another deck first to move this card.</p>
          ) : (
            <div {...deckList}>
              {targets.map((deck) => (
                <button
                  key={deck.id}
                  type="button"
                  disabled={busy}
                  {...deckOption}
                  onClick={() => void handleMove(deck.id)}
                >
                  <span>{deck.name}</span>
                </button>
              ))}
            </div>
          )}

          {error ? (
            <p role="alert" {...uiStyles.errorText}>
              {error}
            </p>
          ) : null}

          <div {...uiStyles.dialogActions}>
            <Dialog.Close {...buttonStyle("outline")}>Cancel</Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Root>
  );
}
