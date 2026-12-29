import { useState } from "react";
import { Pencil, Pin, PinOff, Trash2 } from "lucide-react";
import { ConfirmDialog, FormDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import type { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { armin } from "@/lib/data/client";
import { useArminMutation } from "@/lib/data/use-armin-mutation";
import type { UiDeck } from "@/types/view-models";

export function DeckActionItems({
  pinned,
  onTogglePin,
  onRename,
  onDelete,
  Item,
  Separator,
}: {
  pinned: boolean;
  onTogglePin: () => void;
  onRename: () => void;
  onDelete: () => void;
  Item: typeof DropdownMenuItem;
  Separator: typeof DropdownMenuSeparator;
}) {
  return (
    <>
      <Item onClick={onTogglePin}>
        {pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
        {pinned ? "Unpin from sidebar" : "Pin to sidebar"}
      </Item>
      <Item onClick={onRename}>
        <Pencil className="h-4 w-4" />
        Rename deck
      </Item>
      <Separator />
      <Item variant="destructive" onClick={onDelete}>
        <Trash2 className="h-4 w-4" />
        Delete deck
      </Item>
    </>
  );
}

export function useDeckActions({ onDeleted }: { onDeleted?: (deck: UiDeck) => void } = {}) {
  const [renameOpen, setRenameOpen] = useState(false);
  const [renamingDeck, setRenamingDeck] = useState<UiDeck | null>(null);
  const [renameName, setRenameName] = useState("");
  const [closingAfterRename, setClosingAfterRename] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingDeck, setDeletingDeck] = useState<UiDeck | null>(null);
  const [closingAfterDelete, setClosingAfterDelete] = useState(false);

  const updateDeck = useArminMutation({
    mutationFn: (input: { id: string; version: number; name: string }) => armin.decks.update(input),
    onMutate: () => {
      setClosingAfterRename(true);
      setRenameOpen(false);
    },
    successToast: (_result, deck) => ({ title: "Deck renamed", description: deck.name }),
    errorTitle: "Couldn’t rename deck",
  });

  const deleteDeck = useArminMutation({
    mutationFn: (deck: UiDeck) => armin.decks.delete(deck.id),
    onMutate: (deck) => {
      setClosingAfterDelete(true);
      setDeleteOpen(false);
      onDeleted?.(deck);
    },
    successToast: "Deck deleted",
    errorTitle: "Couldn’t delete deck",
    staleAware: false,
  });

  const setPinned = useArminMutation({
    mutationFn: (input: { deck: UiDeck; pinned: boolean }) =>
      armin.decks.setPinned(input.deck.id, input.pinned),
    errorTitle: ({ pinned }) => (pinned ? "Couldn’t pin deck" : "Couldn’t unpin deck"),
    staleAware: false,
  });

  const submitRename = () => {
    if (!renamingDeck || !renameName.trim()) return;
    updateDeck.mutate({
      id: renamingDeck.id,
      version: renamingDeck.version,
      name: renameName.trim(),
    });
  };

  const dialogs = (
    <>
      <FormDialog
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
        onExitComplete={() => {
          setRenamingDeck(null);
          setRenameName("");
          setClosingAfterRename(false);
        }}
        title="Rename deck"
        description="Choose a new name for this deck."
        submitLabel="Save"
        submitDisabled={!renameName.trim() || renameName.trim() === renamingDeck?.name}
        busy={updateDeck.isPending || closingAfterRename}
        onSubmit={submitRename}
      >
        <Input
          aria-label="Deck name"
          placeholder="Deck name"
          value={renameName}
          autoFocus
          onChange={(e) => setRenameName(e.target.value)}
        />
      </FormDialog>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onExitComplete={() => {
          setDeletingDeck(null);
          setClosingAfterDelete(false);
        }}
        title="Delete deck?"
        description={
          deletingDeck
            ? `“${deletingDeck.name}” and all ${deletingDeck.total.toLocaleString()} flashcards in it will be permanently removed.`
            : undefined
        }
        confirmLabel="Delete deck"
        variant="destructive"
        busy={deleteDeck.isPending || closingAfterDelete}
        onConfirm={() => {
          if (deletingDeck) deleteDeck.mutate(deletingDeck);
        }}
      />
    </>
  );

  return {
    togglePin: (deck: UiDeck, pinned: boolean) => setPinned.mutate({ deck, pinned: !pinned }),
    rename: (deck: UiDeck) => {
      setRenamingDeck(deck);
      setRenameName(deck.name);
      setRenameOpen(true);
    },
    remove: (deck: UiDeck) => {
      setDeletingDeck(deck);
      setDeleteOpen(true);
    },
    dialogs,
  };
}
