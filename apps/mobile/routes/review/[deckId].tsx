import { useState } from "react";
import { useParams } from "one";
import { useQuery } from "convex/react";
import { api } from "@armin/backend/api";
import { AuthGate } from "../../components/AuthGate";
import { ReviewSession } from "../../components/ReviewSession";
import { useSessionUserId } from "../../lib/auth-client";
import { queryNowBucket, readCachedDeck } from "../../lib/local-cache";

export { ScreenError as ErrorBoundary } from "../../components/ScreenError";

function DeckReviewContent() {
  const { deckId } = useParams<{ deckId: string }>();
  const [now] = useState(queryNowBucket);
  const userId = useSessionUserId() ?? "";
  const liveDeck = useQuery(api.decks.get, deckId ? { deckId, now } : "skip");
  const deck = liveDeck === undefined ? readCachedDeck(userId, deckId) : liveDeck;

  return <ReviewSession deckId={deckId} deckName={deck?.name ?? "Deck review"} />;
}

export default function DeckReviewScreen() {
  return (
    <AuthGate>
      <DeckReviewContent />
    </AuthGate>
  );
}
