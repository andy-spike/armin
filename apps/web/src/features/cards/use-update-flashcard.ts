import { useMutation } from "@tanstack/react-query";
import type { CardFormValues } from "@/features/cards/flashcard-form-dialog";
import { useToast } from "@/components/ui/toast";
import { armin } from "@/lib/data/client";
import { notifySaveError } from "@/lib/data/notify";

export function useUpdateFlashcard(onSaved: () => void) {
  const toast = useToast();
  return useMutation({
    mutationFn: (values: CardFormValues & { id: string; version: number }) =>
      armin.flashcards.update(values),
    onSuccess: () => {
      toast({ tone: "success", title: "Flashcard updated" });
      onSaved();
    },
    onError: (error) => notifySaveError(toast, "Couldn’t update flashcard", error),
  });
}
