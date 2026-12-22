import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { decksQuery, reviewStatusQuery } from "@/lib/queries";
import { useStudyClock } from "@/lib/study-clock";

export function useDecks({ enabled = true }: { enabled?: boolean } = {}) {
  const rows = useQuery({ ...decksQuery(), enabled });
  const status = useQuery({ ...reviewStatusQuery(useStudyClock()), enabled });
  const perDeck = status.data?.perDeck;
  const decks = useMemo(
    () => (rows.data ?? []).map((deck) => ({ ...deck, due: perDeck?.[deck.id] ?? 0 })),
    [rows.data, perDeck],
  );

  return {
    decks,
    listed: rows.isSuccess,
    isLoading: rows.isLoading || status.isLoading,
    isError: rows.isError || status.isError,
    refetch: () => {
      void rows.refetch();
      void status.refetch();
    },
  };
}
