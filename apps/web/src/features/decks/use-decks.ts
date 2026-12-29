import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { decksQuery, reviewStatusQuery } from "@/lib/data/queries";
import { useStudyClock } from "@/features/review/study-clock";

export function useDecks({ enabled = true }: { enabled?: boolean } = {}) {
  const rows = useQuery({ ...decksQuery(), enabled });
  const status = useQuery({ ...reviewStatusQuery(useStudyClock()), enabled });
  const listedDecks = enabled ? rows.data : undefined;
  const perDeck = enabled ? status.data?.perDeck : undefined;
  const decks = useMemo(
    () => (listedDecks ?? []).map((deck) => ({ ...deck, due: perDeck?.[deck.id] ?? 0 })),
    [listedDecks, perDeck],
  );

  return {
    decks,
    listed: enabled && rows.isSuccess,
    isLoading: rows.isLoading || status.isLoading,
    isError: rows.isError || status.isError,
    refetch: () => {
      void rows.refetch();
      void status.refetch();
    },
  };
}
