import { useState } from "react";
import { CardInfoDialog } from "@/features/cards/card-info-dialog";
import {
  FlashcardDeleteDialog,
  type FlashcardDeleteRequest,
} from "@/features/cards/flashcard-tile";
import { MoveFlashcardDialog } from "@/features/cards/move-flashcard-dialog";
import { useToast } from "@/components/ui/toast";
import { armin } from "@/lib/data/client";
import { useArminMutation } from "@/lib/data/use-armin-mutation";
import { useDeleteConsequences } from "@/features/cards/use-delete-consequences";
import type { UiFlashcard } from "@/types/view-models";

export function useFlashcardTileActions() {
  const toast = useToast();
  const [moveTarget, setMoveTarget] = useState<UiFlashcard | null>(null);
  const [infoCardId, setInfoCardId] = useState<string | null>(null);
  const [deleteRequest, setDeleteRequest] = useState<FlashcardDeleteRequest | null>(null);
  const deleteConsequences = useDeleteConsequences();

  const archiveCard = useArminMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) =>
      armin.flashcards.archive(id, archived),
    successToast: (_result, { archived }) => ({
      title: archived ? "Flashcard archived" : "Flashcard unarchived",
    }),
    errorTitle: "Could not update flashcard",
    staleAware: false,
  });

  const deleteCard = useArminMutation({
    mutationFn: (id: string) => armin.flashcards.delete(id),
    onSuccess: () => toast({ tone: "error", title: "Flashcard deleted" }),
    errorTitle: "Couldn’t delete flashcard",
    staleAware: false,
  });

  const requestDelete = (request: FlashcardDeleteRequest) => {
    setDeleteRequest(request);
    deleteConsequences.open(request.card.id, request.loadDeleteConsequences);
  };

  const closeDeleteDialog = () => {
    setDeleteRequest(null);
    deleteConsequences.close();
  };

  const tileProps = (card: UiFlashcard) => ({
    onMove: () => setMoveTarget(card),
    onInfo: () => setInfoCardId(card.id),
    onArchiveToggle: () => void archiveCard.mutateAsync({ id: card.id, archived: !card.archived }),
    loadDeleteConsequences: (id: string) => armin.flashcards.deleteConsequences(id),
    onDeleteRequest: requestDelete,
    onDelete: async () => {
      await deleteCard.mutateAsync(card.id);
    },
  });

  const dialogs = (
    <>
      <MoveFlashcardDialog
        flashcard={moveTarget}
        open={Boolean(moveTarget)}
        onClose={() => setMoveTarget(null)}
      />
      <CardInfoDialog
        flashcardId={infoCardId}
        open={infoCardId !== null}
        onClose={() => setInfoCardId(null)}
      />
      <FlashcardDeleteDialog
        request={deleteRequest}
        consequences={deleteConsequences.consequences}
        consequencesError={deleteConsequences.unavailable}
        onClose={closeDeleteDialog}
        onArchiveInstead={() => {
          const request = deleteRequest;
          closeDeleteDialog();
          void request?.archiveInstead();
        }}
        onConfirm={() => {
          const request = deleteRequest;
          closeDeleteDialog();
          request?.confirmDelete();
        }}
      />
    </>
  );

  return { tileProps, dialogs };
}
