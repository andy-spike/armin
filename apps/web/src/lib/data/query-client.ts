import { QueryClient } from "@tanstack/react-query";
import type { ConvexQueryClient } from "@convex-dev/react-query";
import { rememberResult } from "@/lib/data/last-seen";
import { shareOpeningCards } from "@/lib/data/queries";

export function syncLiveResults(queryClient: QueryClient, convexQueryClient: ConvexQueryClient) {
  const listeners = new Map<string, () => void>();

  const latest = (queryHash: string) => {
    try {
      return convexQueryClient.subscriptions[queryHash]?.watch.localQueryResult() as unknown;
    } catch {
      return undefined;
    }
  };

  queryClient.getQueryCache().subscribe((event) => {
    const { query } = event;
    const { queryHash } = query;
    if (event.type === "updated" && query.state.data !== undefined) {
      rememberResult(query.queryKey, query.state.data);
      shareOpeningCards(queryClient, query);
    }
    if (event.type === "removed") {
      listeners.get(queryHash)?.();
      listeners.delete(queryHash);
      return;
    }
    const subscription = convexQueryClient.subscriptions[queryHash];
    if (!subscription) return;
    if (event.type === "added") {
      listeners.set(
        queryHash,
        subscription.watch.onUpdate(() => {
          if (query.state.data !== undefined) return;
          const value = latest(queryHash);
          if (value !== undefined) queryClient.setQueryData(query.queryKey, value);
        }),
      );
      return;
    }
    if (event.type === "updated" && event.action.type === "success" && !event.action.manual) {
      const value = latest(queryHash);
      if (value !== undefined && value !== query.state.data) {
        queryClient.setQueryData(query.queryKey, value);
      }
    }
  });
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5_000,
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});
