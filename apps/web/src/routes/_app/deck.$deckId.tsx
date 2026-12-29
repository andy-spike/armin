import { createFileRoute, Outlet, redirect, notFound } from "@tanstack/react-router";
import { DeckRouteNotFound } from "@/features/decks/deck-not-found";
import { resolveDeck } from "@/lib/data/queries";

export const Route = createFileRoute("/_app/deck/$deckId")({
  beforeLoad: async ({ context, params, location }) => {
    const deck = await resolveDeck(context.queryClient, params.deckId);
    if (!deck) {
      if (await context.authSession.isSignedIn()) throw notFound();
      throw redirect({ to: "/sign-in", search: { redirect: location.href } });
    }
    if (params.deckId !== deck.slug) {
      throw redirect({
        href: location.href.replace(
          `/deck/${params.deckId}`,
          `/deck/${encodeURIComponent(deck.slug)}`,
        ),
        replace: true,
      });
    }
    return { resolvedDeckId: deck.id, deckSlug: deck.slug };
  },
  component: Outlet,
  notFoundComponent: DeckRouteNotFound,
});
