import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { SessionCard } from "@armin/core/review-session";
import { REVIEW_CONTENT_BLOCK, reviewItemsQuery } from "@/lib/data/queries";
import { toUiReviewUnit, type UiReviewUnit } from "@/types/view-models";

export function useCardContent({
  cards,
  index,
  resetKey,
  practiceSeed,
}: {
  cards: SessionCard<UiReviewUnit>[];
  index: number;
  resetKey?: string;
  practiceSeed?: number;
}) {
  const descriptor = cards[index];
  const blockStart = index - (index % REVIEW_CONTENT_BLOCK);
  const block = (start: number) =>
    reviewItemsQuery(
      cards.slice(start, start + REVIEW_CONTENT_BLOCK).map((item) => item.id),
      practiceSeed,
    );
  const enabled = Boolean(descriptor && descriptor.hydrated === false);
  const contents = useQuery({ ...block(blockStart), enabled });
  useQuery({ ...block(blockStart + REVIEW_CONTENT_BLOCK), enabled, notifyOnChangeProps: [] });
  const [contentCache, setContentCache] = useState(() => ({
    resetKey,
    source: undefined as typeof contents.data,
    cards: new Map<string, UiReviewUnit>(),
  }));
  if (contentCache.resetKey !== resetKey || contentCache.source !== contents.data) {
    const next =
      contentCache.resetKey === resetKey
        ? new Map(contentCache.cards)
        : new Map<string, UiReviewUnit>();
    for (const item of contents.data ?? []) {
      const key = `${item.reviewUnitId}:${item.version}`;
      const displayedKey = descriptor ? `${descriptor.id}:${descriptor.version}` : undefined;
      if (key !== displayedKey || !next.has(key)) next.set(key, toUiReviewUnit(item));
    }
    setContentCache({ resetKey, source: contents.data, cards: next });
  }
  const hydratedCards = contentCache.cards;
  const card = useMemo(() => {
    if (descriptor?.hydrated !== false) return descriptor;
    const hydrated = hydratedCards.get(`${descriptor.id}:${descriptor.version}`);
    return hydrated ? { ...descriptor, ...hydrated } : undefined;
  }, [descriptor, hydratedCards]);
  const loading = Boolean(descriptor && !card && !contents.isError && !contents.data);

  return { descriptor, card, contents, loading };
}
