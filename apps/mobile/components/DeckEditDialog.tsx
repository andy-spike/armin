import { useState } from "react";
import { Dialog } from "one/ui";
import { useMutation, useQuery } from "convex/react";
import { api } from "@armin/backend/api";
import type { Id } from "@armin/backend/types";
import { errorMessage, plural } from "../lib/format";
import { tokens, uiStyles } from "../lib/theme";
import { Button, buttonStyle } from "./Button";

export function EditDeckDialog({
  deck,
  open,
  onOpenChange,
}: {
  deck: {
    id: Id<"decks">;
    version: number;
    name: string;
    description: string | null;
  };
  open: boolean;
  onOpenChange: (next: boolean) => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} presentation="adaptive">
      <Dialog.Viewport>
        <Dialog.Backdrop {...uiStyles.dialogBackdrop} />
        <Dialog.Popup {...uiStyles.dialogPopup}>
          {open ? (
            <EditDeckForm
              key={`${deck.id}-${deck.version}`}
              deck={deck}
              onClose={() => onOpenChange(false)}
            />
          ) : null}
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Root>
  );
}

function EditDeckForm({
  deck,
  onClose,
}: {
  deck: {
    id: Id<"decks">;
    version: number;
    name: string;
    description: string | null;
  };
  onClose: () => void;
}) {
  const [name, setName] = useState(deck.name);
  const [description, setDescription] = useState(deck.description ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const updateDeck = useMutation(api.decks.update);

  const handleSubmit = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await updateDeck({
        deckId: deck.id,
        expectedVersion: deck.version,
        name: trimmed,
        description: description.trim() || null,
      });
      if (result.status === "conflict") {
        setError("This deck was updated elsewhere. Close and reopen to try again.");
      } else {
        onClose();
      }
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  };

  return (
    <>
      <Dialog.Title {...uiStyles.sectionHeading}>Edit deck</Dialog.Title>
      <form onSubmit={(event) => void handleSubmit(event)} {...uiStyles.form}>
        <div {...uiStyles.field}>
          <label htmlFor="edit-deck-name" {...uiStyles.labelText}>
            Name
          </label>
          <input
            id="edit-deck-name"
            type="text"
            {...uiStyles.input}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div {...uiStyles.field}>
          <label htmlFor="edit-deck-desc" {...uiStyles.labelText}>
            Description (optional)
          </label>
          <textarea
            id="edit-deck-desc"
            {...uiStyles.textarea}
            value={description}
            placeholder="What this deck covers"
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
            Save
          </Button>
        </div>
      </form>
    </>
  );
}

export function DeleteDeckDialog({
  deckId,
  deckName,
  cardCount,
  open,
  onOpenChange,
  onDeleted,
}: {
  deckId: Id<"decks">;
  deckName: string;
  cardCount: number;
  open: boolean;
  onOpenChange: (next: boolean) => void;
  onDeleted: () => void;
}) {
  const removeDeck = useMutation(api.decks.remove);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await removeDeck({ deckId });
      onOpenChange(false);
      onDeleted();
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
          <Dialog.Title {...uiStyles.sectionHeading}>Delete “{deckName}”?</Dialog.Title>
          <Dialog.Description {...uiStyles.mutedText}>
            {cardCount > 0
              ? `This permanently deletes the deck, ${plural(cardCount, "flashcard")}, and their review history.`
              : "This permanently deletes the deck."}
          </Dialog.Description>
          {error ? (
            <p role="alert" {...uiStyles.errorText}>
              {error}
            </p>
          ) : null}
          <div {...uiStyles.dialogActions}>
            <Dialog.Close {...buttonStyle("outline")}>Cancel</Dialog.Close>
            <Button variant="outline" busy={busy} onClick={() => void handleDelete()}>
              <span style={{ color: tokens.danger }}>Delete deck</span>
            </Button>
          </div>
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Root>
  );
}

export function DeckSchedulingDialog({
  deckId,
  open,
  onOpenChange,
}: {
  deckId: Id<"decks">;
  open: boolean;
  onOpenChange: (next: boolean) => void;
}) {
  const data = useQuery(api.settings.getDeck, open ? { deckId } : "skip");

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} presentation="adaptive">
      <Dialog.Viewport>
        <Dialog.Backdrop {...uiStyles.dialogBackdrop} />
        <Dialog.Popup {...uiStyles.dialogPopup}>
          <Dialog.Title {...uiStyles.sectionHeading}>Deck scheduling</Dialog.Title>
          {data ? (
            <DeckSchedulingForm
              key={`${deckId}-${data.overrides.requestRetention ?? "g"}-${data.overrides.maximumInterval ?? "g"}`}
              deckId={deckId}
              globalRetention={Math.round(data.global.requestRetention * 100)}
              globalMaxInterval={data.global.maximumInterval}
              initialRetention={
                data.overrides.requestRetention != null
                  ? String(Math.round(data.overrides.requestRetention * 100))
                  : ""
              }
              initialMaxInterval={
                data.overrides.maximumInterval != null ? String(data.overrides.maximumInterval) : ""
              }
              onClose={() => onOpenChange(false)}
            />
          ) : (
            <p {...uiStyles.mutedText}>Loading deck settings…</p>
          )}
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Root>
  );
}

function DeckSchedulingForm({
  deckId,
  globalRetention,
  globalMaxInterval,
  initialRetention,
  initialMaxInterval,
  onClose,
}: {
  deckId: Id<"decks">;
  globalRetention: number;
  globalMaxInterval: number;
  initialRetention: string;
  initialMaxInterval: string;
  onClose: () => void;
}) {
  const [retention, setRetention] = useState(initialRetention);
  const [maxInterval, setMaxInterval] = useState(initialMaxInterval);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const updateDeckSettings = useMutation(api.settings.updateDeck);

  const handleSave = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const retentionTrimmed = retention.trim();
      const maxTrimmed = maxInterval.trim();
      const nextRetention = retentionTrimmed ? Number(retentionTrimmed) / 100 : null;
      const nextMax = maxTrimmed ? Number(maxTrimmed) : null;
      if (
        nextRetention !== null &&
        (!Number.isFinite(nextRetention) || nextRetention < 0.7 || nextRetention > 0.99)
      ) {
        setError("Target retention must be between 70% and 99%.");
        setBusy(false);
        return;
      }
      if (nextMax !== null && (!Number.isFinite(nextMax) || nextMax < 1)) {
        setError("Maximum interval must be at least 1 day.");
        setBusy(false);
        return;
      }
      await updateDeckSettings({
        deckId,
        requestRetention: nextRetention,
        maximumInterval: nextMax,
      });
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  };

  return (
    <form onSubmit={(event) => void handleSave(event)} {...uiStyles.form}>
      <p {...uiStyles.metaText}>Leave a field blank to inherit your library default.</p>
      <div {...uiStyles.field}>
        <label htmlFor="deck-retention" {...uiStyles.labelText}>
          Target retention (%)
        </label>
        <input
          id="deck-retention"
          type="number"
          inputMode="numeric"
          {...uiStyles.input}
          value={retention}
          placeholder={`Default (${globalRetention}%)`}
          onChange={(event) => setRetention(event.target.value)}
        />
      </div>
      <div {...uiStyles.field}>
        <label htmlFor="deck-max-interval" {...uiStyles.labelText}>
          Maximum interval (days)
        </label>
        <input
          id="deck-max-interval"
          type="number"
          inputMode="numeric"
          {...uiStyles.input}
          value={maxInterval}
          placeholder={`Default (${globalMaxInterval} days)`}
          onChange={(event) => setMaxInterval(event.target.value)}
        />
      </div>
      {error ? (
        <p role="alert" {...uiStyles.errorText}>
          {error}
        </p>
      ) : null}
      <div {...uiStyles.dialogActions}>
        <Dialog.Close {...buttonStyle("outline")}>Cancel</Dialog.Close>
        <Button type="submit" busy={busy}>
          Save
        </Button>
      </div>
    </form>
  );
}
