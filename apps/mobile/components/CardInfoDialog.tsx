import { style } from "one";
import { Dialog } from "one/ui";
import { useQuery } from "convex/react";
import { formatInterval } from "@armin/core/study";
import { api } from "@armin/backend/api";
import { tokens, uiStyles } from "../lib/theme";
import { buttonStyle } from "./Button";
import { StateChip } from "./StateChip";
import { LoadingState } from "./States";

const RATING_LABELS: Record<number, string> = {
  1: "Again",
  2: "Hard",
  3: "Good",
  4: "Easy",
};

const body = style({
  display: "flex",
  flexDirection: "column",
  gap: 20,
  maxHeight: "65vh",
  overflowX: "hidden",
  overflowY: "auto",
});

const statGrid = style({
  display: "grid",
  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  gap: 12,
  paddingBlock: 12,
  borderBlockWidth: 1,
  borderBlockStyle: "solid",
  borderBlockColor: tokens.ui2,
  margin: 0,
});

const statValue = style({
  margin: 0,
  marginTop: 2,
  fontSize: 16,
  fontWeight: 600,
  color: tokens.ink,
  fontVariantNumeric: "tabular-nums",
});

const historyRow = style({
  display: "flex",
  alignItems: "baseline",
  justifyContent: "space-between",
  gap: 12,
  paddingBlock: 8,
  borderBottomWidth: 1,
  borderBottomStyle: "solid",
  borderBottomColor: tokens.ui,
  fontSize: 14,
});

function formatDue(due: number, now: number) {
  return due <= now ? "Now" : `In ${formatInterval(now, due)}`;
}

function formatDate(timestamp: number) {
  try {
    return new Date(timestamp).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

export function CardInfoDialog({
  flashcardId,
  open,
  onOpenChange,
}: {
  flashcardId: string | null;
  open: boolean;
  onOpenChange: (next: boolean) => void;
}) {
  const info = useQuery(api.review.cardInfo, open && flashcardId ? { flashcardId } : "skip");

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} presentation="adaptive">
      <Dialog.Viewport>
        <Dialog.Backdrop {...uiStyles.dialogBackdrop} />
        <Dialog.Popup {...uiStyles.dialogPopup}>
          <Dialog.Title {...uiStyles.sectionHeading}>Card info</Dialog.Title>

          {info === undefined ? (
            <LoadingState label="Loading card details…" />
          ) : info === null ? (
            <p {...uiStyles.mutedText}>This card is no longer available.</p>
          ) : (
            <div {...body}>
              <p {...uiStyles.metaText}>{info.flashcard.deckName}</p>

              {info.units.map((unit) => {
                const studied = unit.state !== 0;
                return (
                  <div
                    key={unit.reviewUnitId}
                    style={{ display: "flex", flexDirection: "column", gap: 10 }}
                  >
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}
                    >
                      <StateChip state={unit.state} locked={unit.locked} archived={unit.archived} />
                      {unit.buried ? (
                        <span {...uiStyles.metaText} style={{ color: tokens.hard }}>
                          Buried
                        </span>
                      ) : null}
                    </div>

                    {studied ? (
                      <dl {...statGrid}>
                        <div>
                          <dt {...uiStyles.labelText}>Due</dt>
                          <dd {...statValue}>{formatDue(unit.due, info.serverNow)}</dd>
                        </div>
                        <div>
                          <dt {...uiStyles.labelText}>Recall</dt>
                          <dd {...statValue}>
                            {unit.retrievability == null
                              ? "—"
                              : `${Math.round(unit.retrievability * 100)}%`}
                          </dd>
                        </div>
                        <div>
                          <dt {...uiStyles.labelText}>Stability</dt>
                          <dd {...statValue}>{unit.stability.toFixed(1)}d</dd>
                        </div>
                        <div>
                          <dt {...uiStyles.labelText}>Difficulty</dt>
                          <dd {...statValue}>{unit.difficulty.toFixed(1)}/10</dd>
                        </div>
                        <div>
                          <dt {...uiStyles.labelText}>Reviews</dt>
                          <dd {...statValue}>{unit.reps}</dd>
                        </div>
                        <div>
                          <dt {...uiStyles.labelText}>Lapses</dt>
                          <dd {...statValue}>{unit.lapses}</dd>
                        </div>
                      </dl>
                    ) : (
                      <p {...uiStyles.mutedText} style={{ fontSize: 14 }}>
                        Not studied yet. Its FSRS schedule starts after the first review.
                      </p>
                    )}
                  </div>
                );
              })}

              <section>
                <h3 {...uiStyles.labelText} style={{ marginBottom: 6 }}>
                  Recent reviews
                </h3>
                {info.reviews.length === 0 ? (
                  <p {...uiStyles.mutedText} style={{ fontSize: 14 }}>
                    No reviews yet.
                  </p>
                ) : (
                  <div>
                    {info.reviews.slice(0, 12).map((review) => (
                      <div key={review.reviewLogId} {...historyRow}>
                        <span {...uiStyles.metaText}>{formatDate(review.review)}</span>
                        <span
                          style={{
                            fontWeight: 600,
                            color: review.rating === 1 ? tokens.again : tokens.ink,
                          }}
                        >
                          {RATING_LABELS[review.rating] ?? "Rated"}
                        </span>
                        <span {...uiStyles.metaText}>{review.stateName}</span>
                        <span {...uiStyles.monoText}>{formatInterval(0, review.intervalMs)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          <div {...uiStyles.dialogActions}>
            <Dialog.Close {...buttonStyle("outline")}>Close</Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Root>
  );
}
