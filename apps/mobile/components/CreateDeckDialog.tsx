import { useState } from "react";
import { Dialog } from "one/ui";
import { useMutation } from "convex/react";
import { api } from "@armin/backend/api";
import { errorMessage, newRequestId } from "../lib/format";
import { uiStyles } from "../lib/theme";
import { Button, buttonStyle } from "./Button";

export function CreateDeckDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  onCreated?: (deckId: string) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const createDeck = useMutation(api.decks.create);

  const handleSubmit = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await createDeck({
        name: trimmed,
        description: description.trim() || null,
        requestId: newRequestId(),
      });
      setName("");
      setDescription("");
      onOpenChange(false);
      onCreated?.(result.id);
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
          <div>
            <Dialog.Title {...uiStyles.sectionHeading}>New deck</Dialog.Title>
            <Dialog.Description {...uiStyles.mutedText} style={{ marginTop: 4 }}>
              One subject, and the ideas it builds on.
            </Dialog.Description>
          </div>
          <form onSubmit={(event) => void handleSubmit(event)} {...uiStyles.form}>
            <div {...uiStyles.field}>
              <label htmlFor="deck-name" {...uiStyles.labelText}>
                Name
              </label>
              <input
                id="deck-name"
                type="text"
                {...uiStyles.input}
                value={name}
                placeholder="Linear algebra"
                onChange={(event) => setName(event.target.value)}
              />
            </div>

            <div {...uiStyles.field}>
              <label htmlFor="deck-description" {...uiStyles.labelText}>
                Description (optional)
              </label>
              <textarea
                id="deck-description"
                {...uiStyles.textarea}
                value={description}
                placeholder="Core definitions, proofs, and intuition"
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>

            {error ? (
              <p role="alert" {...uiStyles.errorText}>
                {error}
              </p>
            ) : null}

            <div {...uiStyles.dialogActions}>
              <Dialog.Close {...buttonStyle("outline")}>Cancel</Dialog.Close>
              <Button type="submit" busy={busy} disabled={!name.trim()}>
                Create deck
              </Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Root>
  );
}
