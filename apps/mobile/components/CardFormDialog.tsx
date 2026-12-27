import { useState } from "react";
import { style } from "one";
import { Dialog } from "one/ui";
import { useMutation } from "convex/react";
import type { BasicContent, ClozeContent, TypeAnswerContent } from "@armin/core/flashcard-types";
import { api } from "@armin/backend/api";
import type { Id } from "@armin/backend/types";
import { errorMessage, newRequestId } from "../lib/format";
import { uiStyles } from "../lib/theme";
import { Button, buttonStyle } from "./Button";
import { CardTypeSelector } from "./CardTypeSelector";

export type EditableCardType = "basic" | "basic_reversed" | "cloze" | "type_answer";

export type EditableFlashcard = {
  id: Id<"flashcards">;
  version: number;
  type: string;
  content: unknown;
  tags: string[];
};

const TYPE_OPTIONS: { value: EditableCardType; label: string; hint: string }[] = [
  { value: "basic", label: "Basic", hint: "A question on the front, its answer on the back." },
  {
    value: "basic_reversed",
    label: "Reversed",
    hint: "Asked both ways, front to back and back to front.",
  },
  { value: "cloze", label: "Cloze", hint: "Hide part of a sentence with {{1::double braces}}." },
  { value: "type_answer", label: "Type", hint: "Type the exact answer before checking." },
];

const formScroll = style({
  display: "flex",
  flexDirection: "column",
  gap: 16,
  maxHeight: "65vh",
  overflowX: "hidden",
  overflowY: "auto",
});

export function isMobileEditableType(type: string): type is EditableCardType {
  return (
    type === "basic" || type === "basic_reversed" || type === "cloze" || type === "type_answer"
  );
}

function parseTags(raw: string) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const clean = part.trim().replace(/^#+/, "");
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

function initialFields(card?: EditableFlashcard | null) {
  if (!card || !isMobileEditableType(card.type)) {
    return {
      type: "basic" as EditableCardType,
      front: "",
      back: "",
      clozeText: "",
      clozeExtra: "",
      accepted: "",
      tags: "",
    };
  }
  const tags = card.tags.join(", ");
  if (card.type === "cloze") {
    const c = card.content as ClozeContent;
    return {
      type: "cloze" as EditableCardType,
      front: "",
      back: "",
      clozeText: c.text ?? "",
      clozeExtra: c.extra ?? "",
      accepted: "",
      tags,
    };
  }
  if (card.type === "type_answer") {
    const c = card.content as TypeAnswerContent;
    return {
      type: "type_answer" as EditableCardType,
      front: c.prompt ?? "",
      back: c.answer ?? "",
      clozeText: "",
      clozeExtra: "",
      accepted: (c.acceptedAnswers ?? []).join(", "),
      tags,
    };
  }
  const c = card.content as BasicContent;
  return {
    type: card.type,
    front: c.front ?? "",
    back: c.back ?? "",
    clozeText: "",
    clozeExtra: "",
    accepted: "",
    tags,
  };
}

export function CardFormDialog({
  deckId,
  editCard,
  open,
  onOpenChange,
  onSaved,
}: {
  deckId?: Id<"decks">;
  editCard?: EditableFlashcard | null;
  open: boolean;
  onOpenChange: (next: boolean) => void;
  onSaved?: () => void;
}) {
  const formKey = editCard ? `edit-${editCard.id}-${editCard.version}` : `create-${open}`;
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} presentation="adaptive">
      <Dialog.Viewport>
        <Dialog.Backdrop {...uiStyles.dialogBackdrop} />
        <Dialog.Popup {...uiStyles.dialogPopup}>
          {open ? (
            <CardFormBody
              key={formKey}
              deckId={deckId}
              editCard={editCard}
              onClose={() => onOpenChange(false)}
              onSaved={onSaved}
            />
          ) : null}
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Root>
  );
}

function CardFormBody({
  deckId,
  editCard,
  onClose,
  onSaved,
}: {
  deckId?: Id<"decks">;
  editCard?: EditableFlashcard | null;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const isEdit = Boolean(editCard);
  const editable = !editCard || isMobileEditableType(editCard.type);
  const seed = initialFields(editCard);

  const [type, setType] = useState<EditableCardType>(seed.type);
  const [front, setFront] = useState(seed.front);
  const [back, setBack] = useState(seed.back);
  const [clozeText, setClozeText] = useState(seed.clozeText);
  const [clozeExtra, setClozeExtra] = useState(seed.clozeExtra);
  const [accepted, setAccepted] = useState(seed.accepted);
  const [tagsInput, setTagsInput] = useState(seed.tags);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const createFlashcard = useMutation(api.flashcards.create);
  const updateFlashcard = useMutation(api.flashcards.update);

  if (!editable) {
    return (
      <>
        <Dialog.Title {...uiStyles.sectionHeading}>Edit on the web</Dialog.Title>
        <Dialog.Description {...uiStyles.mutedText}>
          Image occlusion and concept cards have dedicated editors in Armin on the web. You can
          still study, archive, move, or delete them here.
        </Dialog.Description>
        <div {...uiStyles.dialogActions}>
          <Dialog.Close {...buttonStyle("outline")}>Close</Dialog.Close>
        </div>
      </>
    );
  }

  const canSubmit =
    type === "cloze" ? Boolean(clozeText.trim()) : Boolean(front.trim() && back.trim());

  const handleSubmit = async (event: { preventDefault: () => void }) => {
    event.preventDefault();
    if (!canSubmit || busy) return;
    setBusy(true);
    setError(null);
    try {
      const content =
        type === "cloze"
          ? { text: clozeText.trim(), ...(clozeExtra.trim() ? { extra: clozeExtra.trim() } : {}) }
          : type === "type_answer"
            ? {
                prompt: front.trim(),
                answer: back.trim(),
                acceptedAnswers: accepted
                  .split(",")
                  .map((item) => item.trim())
                  .filter(Boolean),
              }
            : { front: front.trim(), back: back.trim() };

      const tags = parseTags(tagsInput);

      if (editCard) {
        const result = await updateFlashcard({
          flashcardId: editCard.id,
          expectedVersion: editCard.version,
          type,
          content,
          tags,
        });
        if (result.status === "conflict") {
          setError(result.message);
          setBusy(false);
          return;
        }
      } else if (deckId) {
        await createFlashcard({
          deckId,
          type,
          content,
          tags,
          requestId: newRequestId(),
        });
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
    setBusy(false);
  };

  return (
    <>
      <Dialog.Title {...uiStyles.sectionHeading}>
        {isEdit ? "Edit flashcard" : "New flashcard"}
      </Dialog.Title>

      <CardTypeSelector options={TYPE_OPTIONS} value={type} onChange={setType} />
      <Dialog.Description {...uiStyles.metaText} style={{ marginTop: -10 }}>
        {TYPE_OPTIONS.find((option) => option.value === type)?.hint}
      </Dialog.Description>

      <form onSubmit={(event) => void handleSubmit(event)} {...formScroll}>
        {type === "cloze" ? (
          <>
            <div {...uiStyles.field}>
              <label htmlFor="cloze-text" {...uiStyles.labelText}>
                Cloze text
              </label>
              <textarea
                id="cloze-text"
                {...uiStyles.textarea}
                value={clozeText}
                placeholder="The {{1::mitochondria}} makes most of a cell’s ATP"
                onChange={(event) => setClozeText(event.target.value)}
              />
            </div>
            <div {...uiStyles.field}>
              <label htmlFor="cloze-extra" {...uiStyles.labelText}>
                Extra note (optional)
              </label>
              <textarea
                id="cloze-extra"
                {...uiStyles.textarea}
                value={clozeExtra}
                placeholder="Shown with the answer"
                onChange={(event) => setClozeExtra(event.target.value)}
              />
            </div>
          </>
        ) : (
          <>
            <div {...uiStyles.field}>
              <label htmlFor="card-front" {...uiStyles.labelText}>
                {type === "type_answer" ? "Prompt" : "Front"}
              </label>
              <textarea
                id="card-front"
                {...uiStyles.textarea}
                value={front}
                placeholder="Question or prompt"
                onChange={(event) => setFront(event.target.value)}
              />
            </div>
            <div {...uiStyles.field}>
              <label htmlFor="card-back" {...uiStyles.labelText}>
                {type === "type_answer" ? "Expected answer" : "Back"}
              </label>
              <textarea
                id="card-back"
                {...uiStyles.textarea}
                value={back}
                placeholder="Answer"
                onChange={(event) => setBack(event.target.value)}
              />
            </div>
            {type === "type_answer" ? (
              <div {...uiStyles.field}>
                <label htmlFor="card-accepted" {...uiStyles.labelText}>
                  Also accept (optional, comma-separated)
                </label>
                <input
                  id="card-accepted"
                  type="text"
                  {...uiStyles.input}
                  value={accepted}
                  placeholder="Alternate spellings or synonyms"
                  onChange={(event) => setAccepted(event.target.value)}
                />
              </div>
            ) : null}
          </>
        )}

        <div {...uiStyles.field}>
          <label htmlFor="card-tags" {...uiStyles.labelText}>
            Tags (optional, comma-separated)
          </label>
          <input
            id="card-tags"
            type="text"
            autoCapitalize="none"
            {...uiStyles.input}
            value={tagsInput}
            placeholder="biology, exam-1"
            onChange={(event) => setTagsInput(event.target.value)}
          />
        </div>

        {error ? (
          <p role="alert" {...uiStyles.errorText}>
            {error}
          </p>
        ) : null}

        <div {...uiStyles.dialogActions}>
          <Dialog.Close {...buttonStyle("outline")}>Cancel</Dialog.Close>
          <Button type="submit" busy={busy} disabled={!canSubmit}>
            {isEdit ? "Save" : "Add card"}
          </Button>
        </div>
      </form>
    </>
  );
}
