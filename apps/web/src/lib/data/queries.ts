import { queryOptions, type Query, type QueryClient } from "@tanstack/react-query";
import { convexQuery } from "@convex-dev/react-query";
import { api } from "@armin/backend/api";
import type { FunctionArgs, FunctionReference, FunctionReturnType } from "convex/server";
import { STATS_COMPACT_HEATMAP_WEEKS } from "@armin/core/stats";
import { BROWSE_PAGE_SIZE } from "@armin/core/study";
import { lastSeen } from "@/lib/data/last-seen";
import { studyClockNow } from "@/features/review/study-clock";

const LIVE_GC_MS = 5 * 60_000;
const HEAVY_GC_MS = 30_000;

function subscribed<Query extends FunctionReference<"query">>(
  query: Query,
  args: FunctionArgs<Query>,
  gcTime: number,
) {
  return {
    ...convexQuery(query, args),
    gcTime,
    placeholderData: () => lastSeen(query, args),
  };
}

function live<Query extends FunctionReference<"query">>(query: Query, args: FunctionArgs<Query>) {
  return subscribed(query, args, LIVE_GC_MS);
}

function heavy<Query extends FunctionReference<"query">>(query: Query, args: FunctionArgs<Query>) {
  return subscribed(query, args, HEAVY_GC_MS);
}

function keepingPrevious<Query extends FunctionReference<"query">>(
  query: Query,
  args: FunctionArgs<Query>,
) {
  return {
    ...heavy(query, args),
    placeholderData: (previous: FunctionReturnType<Query> | undefined) =>
      lastSeen(query, args) ?? previous,
  };
}

function defined<T extends object>(value: T) {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;
}

export const viewerQuery = () => queryOptions(convexQuery(api.account.viewer, {}));

export const appearanceQuery = () => queryOptions(convexQuery(api.appearance.get, {}));

export const decksQuery = () => queryOptions(live(api.decks.navigation, {}));

export const deckNamesQuery = () =>
  queryOptions({ ...live(api.decks.listNames, {}), select: (decks) => decks ?? [] });

export const deckQuery = (deckId: string, now = studyClockNow()) =>
  queryOptions({ ...heavy(api.decks.get, { deckId, now }), select: (deck) => deck ?? null });

export const tagsQuery = () =>
  queryOptions({ ...live(api.flashcards.listTags, {}), select: (tags) => tags ?? [] });

export const deckTagsQuery = (deckId: string) =>
  queryOptions({
    ...live(api.flashcards.listDeckTags, { deckId }),
    select: (tags) => tags ?? [],
  });

export type BrowseQueryFilters = {
  sort: string;
  state?: number;
  deckId?: string;
  tags?: string[];
  search?: string;
  type?: "concept";
};

export type BrowsePageSpec = { cursor: string | null; endCursor?: string };

export const browsePageQuery = (filters: BrowseQueryFilters, page: BrowsePageSpec) =>
  queryOptions(
    keepingPrevious(api.flashcards.browsePage, {
      ...defined(filters),
      paginationOpts: defined({
        numItems: BROWSE_PAGE_SIZE,
        cursor: page.cursor,
        endCursor: page.endCursor,
      }),
    }),
  );

export const browseCountsQuery = ({ sort: _sort, ...filters }: BrowseQueryFilters) =>
  queryOptions(keepingPrevious(api.flashcards.browseCounts, defined(filters)));

export const reviewStatusQuery = (now = studyClockNow()) =>
  queryOptions(live(api.review.status, { now }));

export const statsOverviewQuery = (deckId?: string, now = studyClockNow()) =>
  queryOptions({ ...heavy(api.stats.overview, defined({ deckId, now })) });

export const statsHeatmapQuery = (weeks = STATS_COMPACT_HEATMAP_WEEKS, now = studyClockNow()) =>
  queryOptions({ ...heavy(api.stats.heatmap, { weeks, now }) });

export const reviewQueueQuery = (deckId?: string, now = studyClockNow()) =>
  queryOptions({
    ...convexQuery(api.review.queue, defined({ deckId, now, metadataOnly: true })),
    gcTime: LIVE_GC_MS,
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[2].deckId === deckId ? previous : undefined,
  });

export const REVIEW_CONTENT_BLOCK = 8;

export const reviewItemsQuery = (ids: string[], practiceSeed?: number) =>
  queryOptions({
    ...(ids.length > 0
      ? convexQuery(
          api.review.items,
          defined({ ids: ids as FunctionArgs<typeof api.review.items>["ids"], practiceSeed }),
        )
      : convexQuery(api.review.items, "skip")),
    gcTime: HEAVY_GC_MS,
  });

const OPENING_CARDS = "review-opening-cards";

const openingCardsQuery = (deckId: string | undefined, now: number) =>
  queryOptions({
    queryKey: [OPENING_CARDS, deckId ?? null, now],
    queryFn: async ({ client }) => {
      const queue = await client.ensureQueryData(reviewQueueQuery(deckId, now));
      const ids = (queue?.items ?? [])
        .slice(0, REVIEW_CONTENT_BLOCK)
        .map((item) => item.reviewUnitId);
      return {
        ids,
        items: ids.length > 0 ? await client.ensureQueryData(reviewItemsQuery(ids)) : [],
      };
    },
    staleTime: Infinity,
    gcTime: LIVE_GC_MS,
  });

type OpeningCards = Awaited<
  ReturnType<NonNullable<ReturnType<typeof openingCardsQuery>["queryFn"]>>
>;

export function shareOpeningCards(queryClient: QueryClient, query: Query) {
  if (query.queryKey[0] !== OPENING_CARDS) return;
  const opening = query.state.data as OpeningCards | undefined;
  if (!opening || opening.ids.length === 0) return;
  queryClient.setQueryData(
    reviewItemsQuery(opening.ids).queryKey,
    (current) => current ?? opening.items,
  );
}

export type CramFilters = {
  states: number[];
  tag?: string;
  forgottenWithinDays?: number;
  includeLocked: boolean;
};

const cramArgs = (deckId: string, filters: CramFilters) =>
  defined({
    deckId,
    states: filters.states,
    tag: filters.tag,
    forgottenWithinDays: filters.forgottenWithinDays,
    includeLocked: filters.includeLocked,
  });

export const cramCountQuery = (deckId: string, filters: CramFilters) =>
  queryOptions({
    ...heavy(api.cram.count, cramArgs(deckId, filters)),
    select: (result) => result?.count ?? 0,
  });

export const cramQueueQuery = (deckId: string, filters: CramFilters, max?: number, seed = 1) =>
  queryOptions(
    heavy(api.cram.queue, defined({ ...cramArgs(deckId, filters), max, seed, metadataOnly: true })),
  );

export const cardInfoQuery = (flashcardId: string | null) =>
  queryOptions({
    ...(flashcardId
      ? live(api.review.cardInfo, { flashcardId })
      : convexQuery(api.review.cardInfo, "skip")),
    select: (info) => info ?? null,
  });

export const conceptPoolQuery = (flashcardId: string | null) =>
  queryOptions({
    ...(flashcardId
      ? live(api.concepts.pool, { flashcardId })
      : convexQuery(api.concepts.pool, "skip")),
    select: (pool) => pool ?? null,
  });

export const conceptAvailabilityQuery = () => queryOptions(live(api.concepts.availability, {}));

export const moveConsequencesQuery = (flashcardId: string | null) =>
  queryOptions({
    ...(flashcardId
      ? live(api.flashcards.moveConsequences, {
          flashcardId: flashcardId as FunctionArgs<
            typeof api.flashcards.moveConsequences
          >["flashcardId"],
        })
      : convexQuery(api.flashcards.moveConsequences, "skip")),
    select: (result) => {
      if (!result) throw new Error("Flashcard not found.");
      return result;
    },
  });

export const graphQuery = (deckId: string) =>
  queryOptions({
    ...heavy(api.graph.getDeck, { deckId }),
    select: (graph) => graph ?? { version: 0, nodes: [], edges: [] },
  });

export const settingsQuery = () =>
  queryOptions({
    ...live(api.settings.get, {}),
    select: (settings) => {
      if (!settings) throw new Error("Settings are not available.");
      return settings;
    },
  });

export const DECK_PAGE_SORT = "due-soon";
export const BROWSE_PAGE_SORT = "created-new";

function prefetchBrowse(queryClient: QueryClient, filters: BrowseQueryFilters) {
  void queryClient.prefetchQuery(browsePageQuery(filters, { cursor: null }));
  void queryClient.prefetchQuery(browseCountsQuery(filters));
}

export async function resolveDeck(queryClient: QueryClient, idOrSlug: string) {
  const listed = queryClient
    .getQueryData(decksQuery().queryKey)
    ?.find((deck) => deck.slug === idOrSlug || deck.id === idOrSlug);
  if (listed) return listed;
  const deck = await queryClient.ensureQueryData(deckQuery(idOrSlug));
  if (deck) queryClient.setQueryData(deckQuery(deck.id).queryKey, (current) => current ?? deck);
  return deck;
}

export function prefetchShell(queryClient: QueryClient) {
  void queryClient.prefetchQuery(viewerQuery());
  void queryClient.prefetchQuery(decksQuery());
  void queryClient.prefetchQuery(reviewStatusQuery());
  void queryClient.prefetchQuery(settingsQuery());
  void queryClient.prefetchQuery(appearanceQuery());
}

export function prefetchDecksPage(queryClient: QueryClient) {
  void queryClient.prefetchQuery(decksQuery());
  void queryClient.prefetchQuery(reviewStatusQuery());
  void queryClient.prefetchQuery(statsHeatmapQuery());
}

export function prefetchStatsPage(queryClient: QueryClient) {
  void queryClient.prefetchQuery(deckNamesQuery());
  void queryClient.prefetchQuery(statsOverviewQuery());
}

export function prefetchDeckPage(queryClient: QueryClient, deckId: string) {
  void queryClient.prefetchQuery(deckQuery(deckId));
  void queryClient.prefetchQuery(deckTagsQuery(deckId));
  prefetchBrowse(queryClient, { sort: DECK_PAGE_SORT, deckId });
}

export function prefetchGraphPage(queryClient: QueryClient, deckId: string) {
  void queryClient.prefetchQuery(deckQuery(deckId));
  void queryClient.prefetchQuery(graphQuery(deckId));
}

export function prefetchBrowsePage(queryClient: QueryClient) {
  void queryClient.prefetchQuery(deckNamesQuery());
  void queryClient.prefetchQuery(tagsQuery());
  prefetchBrowse(queryClient, { sort: BROWSE_PAGE_SORT });
}

export function prefetchReviewPage(queryClient: QueryClient, deckId?: string) {
  if (deckId) void queryClient.prefetchQuery(deckQuery(deckId));
  else void queryClient.prefetchQuery(deckNamesQuery());
  void queryClient.prefetchQuery(reviewQueueQuery(deckId));
  void queryClient.prefetchQuery(openingCardsQuery(deckId, studyClockNow()));
}

export function prefetchCramPage(queryClient: QueryClient, deckId: string) {
  void queryClient.prefetchQuery(deckQuery(deckId));
}

export function prefetchSettingsPage(queryClient: QueryClient) {
  void queryClient.prefetchQuery(settingsQuery());
}
