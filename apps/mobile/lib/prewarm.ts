import { api } from "@armin/backend/api";
import type { Id } from "@armin/backend/types";
import { convex } from "./convex";
import { queryNowBucket } from "./local-cache";

export const REVIEW_WINDOW_SIZE = 8;
const REVIEW_PREWARM_MS = 60_000;

let tabsPrewarmed = false;

export function prewarmTabs() {
  if (!convex || tabsPrewarmed) return;
  tabsPrewarmed = true;
  const now = queryNowBucket();
  try {
    convex.prewarmQuery({
      query: api.decks.list,
      args: { now },
      extendSubscriptionFor: 20_000,
    });
    convex.prewarmQuery({
      query: api.stats.overview,
      args: { now },
      extendSubscriptionFor: 20_000,
    });
    convex.prewarmQuery({
      query: api.flashcards.browsePage,
      args: {
        sort: "created-new",
        paginationOpts: { numItems: 30, cursor: null },
      },
      extendSubscriptionFor: 20_000,
    });
  } catch {}
}

export function prewarmDeck(deckId: string) {
  if (!convex || !deckId) return;
  try {
    convex.prewarmQuery({
      query: api.decks.get,
      args: { deckId, now: queryNowBucket() },
      extendSubscriptionFor: 12_000,
    });
    convex.prewarmQuery({
      query: api.flashcards.browsePage,
      args: {
        deckId,
        sort: "created-new",
        paginationOpts: { numItems: 50, cursor: null },
      },
      extendSubscriptionFor: 12_000,
    });
  } catch {}
}

export function prewarmReviewPreview(reviewUnitId: Id<"reviewUnits">, now: number) {
  if (!convex) return;
  try {
    convex.prewarmQuery({
      query: api.review.preview,
      args: { reviewUnitId, now },
      extendSubscriptionFor: 60_000,
    });
  } catch {}
}

export function prewarmDeckReview(deckId: string) {
  if (!convex || !deckId) return;
  try {
    const client = convex;
    const watch = client.watchQuery(api.review.queue, { deckId, now: queryNowBucket() });
    const prewarmItems = () => {
      const ids = watch.localQueryResult()?.items.slice(0, REVIEW_WINDOW_SIZE);
      if (!ids?.length) return;
      client.prewarmQuery({
        query: api.review.items,
        args: { ids: ids.map((unit) => unit.reviewUnitId) },
        extendSubscriptionFor: REVIEW_PREWARM_MS,
      });
    };
    const unsubscribe = watch.onUpdate(prewarmItems);
    prewarmItems();
    setTimeout(unsubscribe, REVIEW_PREWARM_MS);
  } catch {}
}
