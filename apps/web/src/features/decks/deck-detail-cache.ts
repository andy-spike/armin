import type { QueryClient } from "@tanstack/react-query";
import { decksQuery, reviewStatusQuery } from "@/lib/data/queries";

export function getCachedDeckDetail(queryClient: QueryClient, deckId: string) {
  const deck = queryClient.getQueryData(decksQuery().queryKey)?.find((row) => row.id === deckId);
  const status = queryClient.getQueryData(reviewStatusQuery().queryKey);
  return deck && status ? { ...deck, due: status.perDeck[deck.id] ?? 0 } : undefined;
}

export function getCachedDeckDetailUpdatedAt(queryClient: QueryClient, deckId: string) {
  if (!getCachedDeckDetail(queryClient, deckId)) return undefined;
  return Math.min(
    queryClient.getQueryState(decksQuery().queryKey)?.dataUpdatedAt ?? 0,
    queryClient.getQueryState(reviewStatusQuery().queryKey)?.dataUpdatedAt ?? 0,
  );
}
