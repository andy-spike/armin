import { startTransition, useEffect, useState } from "react";
import { style } from "one";
import { Dialog } from "one/ui";
import { useMutation } from "convex/react";
import type { ImageOcclusionContent } from "@armin/core/flashcard-types";
import { ActionMenu } from "./ActionMenu";
import { AppDialog } from "./AppDialog";
import { api } from "@armin/backend/api";
import type { BrowsePage } from "@armin/backend/types";
import { cardTypeLabel, errorMessage, formatRelativeDue } from "../lib/format";
import { hapticSelect } from "../lib/haptics";
import { tokens, uiStyles } from "../lib/theme";
import { Button, buttonStyle } from "./Button";
import { CardContent, CardPreview } from "./CardContent";
import { CardFormDialog, isMobileEditableType } from "./CardFormDialog";
import { CardInfoDialog } from "./CardInfoDialog";
import { DeleteCardDialog } from "./DeleteCardDialog";
import { MoreVerticalIcon } from "./Icons";
import { ImageOcclusionPreview } from "./ImageOcclusionReview";
import { MoveCardDialog } from "./MoveCardDialog";
import { StateChip } from "./StateChip";

const INITIAL_ROWS = 10;
const REMAINING_ROWS_DELAY_MS = 360;

export type FlashcardItem = BrowsePage["page"][number];

const rowButton = style({
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: 12,
  width: "100%",
  paddingBlock: 14,
  paddingInline: 16,
  borderWidth: 0,
  borderBottomWidth: 1,
  borderBottomStyle: "solid",
  borderBottomColor: tokens.border,
  borderRadius: 0,
  backgroundColor: { default: tokens.surface, active: tokens.surfaceSunken },
  color: tokens.ink,
  textAlign: "left",
});

const rowText = style({
  display: "flex",
  flexDirection: "column",
  flex: 1,
  gap: 3,
  minWidth: 0,
});

const frontText = style({
  minWidth: 0,
  fontSize: 16,
  fontWeight: 500,
  lineHeight: "23px",
  color: tokens.ink,
});

const backText = style({
  minWidth: 0,
  fontSize: 14,
  lineHeight: "21px",
  color: tokens.muted,
});

const detailHeader = style({
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: 12,
});

const headerRight = style({
  display: "flex",
  alignItems: "center",
  gap: 4,
  flexShrink: 0,
});

const detailBody = style({
  display: "flex",
  flexDirection: "column",
  gap: 20,
  maxHeight: "60vh",
  overflowX: "hidden",
  overflowY: "auto",
});

const detailAnswer = style({
  paddingTop: 20,
  borderTopWidth: 1,
  borderTopStyle: "solid",
  borderTopColor: tokens.border,
});

const detailTitle = style({
  margin: 0,
  minWidth: 0,
  fontSize: 18,
  fontWeight: 700,
  lineHeight: "24px",
  color: tokens.ink,
  overflowWrap: "break-word",
});

function detailMeta(card: FlashcardItem, now: number) {
  const parts = [cardTypeLabel(card.type)];
  if (card.locked) parts.push("Unlocks once its prerequisites are learned");
  else if (!card.archived && card.state !== 0) {
    const due = formatRelativeDue(card.due, now);
    parts.push(due === "Now" ? "Due now" : `Due ${due.toLowerCase()}`);
  }
  return parts.join(" · ");
}

export function FlashcardRow({
  card,
  showDeck = false,
  onSelect,
}: {
  card: FlashcardItem;
  showDeck?: boolean;
  onSelect: (card: FlashcardItem) => void;
}) {
  return (
    <button
      type="button"
      {...rowButton}
      onClick={() => {
        hapticSelect();
        onSelect(card);
      }}
    >
      <span {...rowText}>
        <span {...frontText}>
          <CardPreview source={card.front} lines={2} />
        </span>
        <span {...backText}>
          <CardPreview source={card.back} lines={1} />
        </span>
        {showDeck ? (
          <span {...uiStyles.metaText} style={{ marginTop: 3 }}>
            {card.deckName}
          </span>
        ) : null}
      </span>
      <StateChip state={card.state} locked={card.locked} archived={card.archived} />
    </button>
  );
}

export function FlashcardDetailDialog({
  card,
  open,
  onOpenChange,
}: {
  card: FlashcardItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [now] = useState(() => Date.now());
  const [editOpen, setEditOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const archiveMutation = useMutation(api.flashcards.setArchived);

  const openInstead = (setDialogOpen: (next: boolean) => void) => {
    onOpenChange(false);
    setDialogOpen(true);
  };

  const handleToggleArchive = async () => {
    if (!card) return;
    setActionError(null);
    try {
      await archiveMutation({ flashcardId: card.id, archived: !card.archived });
      onOpenChange(false);
    } catch (err) {
      setActionError(errorMessage(err));
    }
  };

  return (
    <>
      <AppDialog open={open} onOpenChange={onOpenChange}>
        {card ? (
          <>
            <div {...detailHeader}>
              <div style={{ minWidth: 0 }}>
                <Dialog.Title {...detailTitle}>{card.deckName}</Dialog.Title>
                <Dialog.Description {...uiStyles.metaText} style={{ marginTop: 2 }}>
                  {detailMeta(card, now)}
                </Dialog.Description>
              </div>
              <div {...headerRight}>
                <StateChip state={card.state} locked={card.locked} archived={card.archived} />
                <ActionMenu
                  label="Card actions"
                  groups={[
                    [
                      { label: "Card info", onSelect: () => openInstead(setInfoOpen) },
                      ...(isMobileEditableType(card.type)
                        ? [{ label: "Edit card", onSelect: () => openInstead(setEditOpen) }]
                        : []),
                      { label: "Move to deck", onSelect: () => openInstead(setMoveOpen) },
                    ],
                    [
                      {
                        label: card.archived ? "Unarchive card" : "Archive card",
                        onSelect: () => void handleToggleArchive(),
                      },
                      {
                        label: "Delete card",
                        destructive: true,
                        onSelect: () => openInstead(setDeleteOpen),
                      },
                    ],
                  ]}
                >
                  <MoreVerticalIcon size={18} />
                </ActionMenu>
              </div>
            </div>
            <div {...detailBody}>
              {card.type === "image_occlusion" ? (
                <ImageOcclusionPreview content={card.content as ImageOcclusionContent} />
              ) : (
                <>
                  <CardContent source={card.front} size="prompt" />
                  {card.back.trim() ? (
                    <div {...detailAnswer}>
                      <CardContent source={card.back} />
                    </div>
                  ) : null}
                </>
              )}
              {card.tags.length > 0 ? (
                <p {...uiStyles.metaText}>{card.tags.map((tag) => `#${tag}`).join("  ")}</p>
              ) : null}
            </div>
            {actionError ? (
              <p role="alert" {...uiStyles.errorText}>
                {actionError}
              </p>
            ) : null}
            <div {...uiStyles.dialogActions}>
              {isMobileEditableType(card.type) ? (
                <Button variant="outline" onClick={() => openInstead(setEditOpen)}>
                  Edit
                </Button>
              ) : null}
              <Dialog.Close {...buttonStyle("outline")}>Close</Dialog.Close>
            </div>
          </>
        ) : null}
      </AppDialog>

      <CardFormDialog
        editCard={
          card
            ? {
                id: card.id,
                version: card.version,
                type: card.type,
                content: card.content,
                tags: card.tags,
              }
            : null
        }
        open={editOpen}
        onOpenChange={setEditOpen}
      />

      <CardInfoDialog flashcardId={card?.id ?? null} open={infoOpen} onOpenChange={setInfoOpen} />

      <MoveCardDialog
        flashcardId={card?.id ?? null}
        currentDeckId={card?.deckId ?? null}
        open={moveOpen}
        onOpenChange={setMoveOpen}
      />

      <DeleteCardDialog
        flashcardId={card?.id ?? null}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />
    </>
  );
}

export function FlashcardList({
  cards,
  showDeck = false,
}: {
  cards: FlashcardItem[];
  showDeck?: boolean;
}) {
  const [selected, setSelected] = useState<FlashcardItem | null>(null);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const timer = setTimeout(
      () => startTransition(() => setExpanded(true)),
      REMAINING_ROWS_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, []);

  const handleSelect = (card: FlashcardItem) => {
    setSelected(card);
    setOpen(true);
  };

  return (
    <>
      <div {...uiStyles.ruledList}>
        {(expanded ? cards : cards.slice(0, INITIAL_ROWS)).map((card) => (
          <FlashcardRow key={card.id} card={card} showDeck={showDeck} onSelect={handleSelect} />
        ))}
      </div>
      <FlashcardDetailDialog card={selected} open={open} onOpenChange={setOpen} />
    </>
  );
}
