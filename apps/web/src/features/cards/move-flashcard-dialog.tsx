import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { buildDeckFilterOptions } from "@/features/cards/browse";
import { armin } from "@/lib/data/client";
import { deckNamesQuery, moveConsequencesQuery } from "@/lib/data/queries";
import { useArminMutation } from "@/lib/data/use-armin-mutation";
import { stripMarkdownForPreview } from "@/lib/markdown-preview";
import { plural } from "@/lib/utils";

type MovableFlashcard = {
  id: string;
  deckId: string;
  front?: string;
};

export function MoveFlashcardDialog({
  flashcard,
  open,
  onClose,
  onMoved,
}: {
  flashcard: MovableFlashcard | null;
  open: boolean;
  onClose: () => void;
  onMoved?: (targetDeckId: string) => void;
}) {
  const [pickedDeckId, setPickedDeckId] = useState<string | null>(null);

  const decksQuery = useQuery({ ...deckNamesQuery(), enabled: open });
  const consequencesQuery = useQuery(
    moveConsequencesQuery(open && flashcard ? flashcard.id : null),
  );

  const otherDecks = (decksQuery.data ?? []).filter((deck) => deck.id !== flashcard?.deckId);
  const deckOptions = buildDeckFilterOptions(otherDecks).filter((option) => option.value !== "");

  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) setPickedDeckId(null);
  }
  const targetDeckId = pickedDeckId ?? otherDecks[0]?.id ?? null;

  const move = useArminMutation({
    mutationFn: () => armin.flashcards.move(flashcard!.id, targetDeckId!),
    successToast: "Flashcard moved",
    errorTitle: "Couldn’t move flashcard",
    staleAware: false,
    onSuccess: () => {
      const destinationDeckId = targetDeckId!;
      onMoved?.(destinationDeckId);
      onClose();
    },
  });

  const consequences = consequencesQuery.data;
  const linkCount = consequences ? consequences.prerequisiteCount + consequences.dependentCount : 0;
  const hasLinks = linkCount > 0;
  const noTargets = !decksQuery.isLoading && otherDecks.length === 0;
  const preview = flashcard?.front ? stripMarkdownForPreview(flashcard.front) : "";

  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      title="Move flashcard to deck"
      description={
        preview
          ? `“${preview.length > 100 ? `${preview.slice(0, 100)}…` : preview}” will be filed under the deck you choose.`
          : "Choose the deck this flashcard should be filed under."
      }
      confirmLabel={hasLinks ? "Move and remove links" : "Move flashcard"}
      hideConfirm={noTargets}
      disabled={!targetDeckId || consequencesQuery.isLoading}
      busy={move.isPending}
      onConfirm={() => move.mutate()}
    >
      {noTargets ? (
        <p className="text-sm text-muted">
          There are no other decks to move this flashcard into. Create another deck first.
        </p>
      ) : (
        <div className="space-y-4">
          <Select
            value={targetDeckId ?? undefined}
            items={deckOptions}
            onValueChange={(next) => setPickedDeckId(next as string)}
          >
            <SelectTrigger className="w-full" aria-label="Destination deck">
              <SelectValue placeholder="Select a deck" />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              <SelectGroup>
                {deckOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          {hasLinks && (
            <div className="rounded-md border border-border bg-surface-sunken p-3 text-sm text-muted">
              <p>
                Prerequisites only connect cards in the same deck, so moving this flashcard will
                remove{" "}
                {consequences!.prerequisiteCount > 0 &&
                  plural(consequences!.prerequisiteCount, "prerequisite link")}
                {consequences!.prerequisiteCount > 0 && consequences!.dependentCount > 0
                  ? " and "
                  : ""}
                {consequences!.dependentCount > 0 &&
                  plural(consequences!.dependentCount, "dependent link")}
                .
              </p>
            </div>
          )}
        </div>
      )}
    </ConfirmDialog>
  );
}
