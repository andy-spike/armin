import { useEffect, type ReactNode } from "react";
import { style } from "one";
import { Values, useValue } from "one/values";
import type { ImageOcclusionContent } from "@armin/core/flashcard-types";
import type { BuryUnit, Id, ReviewQueueItem } from "@armin/backend/types";
import { parseCard } from "../lib/markdown";
import { ensureMathReady, mathTree } from "../lib/mathml";
import { fetchPrivateMediaDataUrl, prefetchCardMedia } from "../lib/media";
import { bottomInset, tokens, uiStyles } from "../lib/theme";

export type UndoAction =
  | {
      kind: "rate";
      reviewUnitId: Id<"reviewUnits">;
      reviewLogId: Id<"reviewLogs">;
      expectedVersion: number;
    }
  | {
      kind: "bury";
      flashcardId: Id<"flashcards">;
      units: BuryUnit[];
    };

export type CachedReviewSnapshot = {
  remaining: number;
  item: ReviewQueueItem | null;
  intervals: [number, string][];
};

export const SESSION_CLOCK_REFRESH_MS = 30_000;

const RATINGS = [
  {
    rating: 1 as const,
    label: "Again",
    tone: style({
      backgroundColor: {
        default: tokens.rateAgain,
        hover: tokens.rateAgainHover,
        active: tokens.rateAgainHover,
      },
      color: tokens.onRateAgain,
    }),
  },
  {
    rating: 2 as const,
    label: "Hard",
    tone: style({
      backgroundColor: {
        default: tokens.rateHard,
        hover: tokens.rateHardHover,
        active: tokens.rateHardHover,
      },
      color: tokens.onRateHard,
    }),
  },
  {
    rating: 3 as const,
    label: "Good",
    tone: style({
      backgroundColor: {
        default: tokens.rateGood,
        hover: tokens.rateGoodHover,
        active: tokens.rateGoodHover,
      },
      color: tokens.onRateGood,
    }),
  },
  {
    rating: 4 as const,
    label: "Easy",
    tone: style({
      backgroundColor: {
        default: tokens.rateEasy,
        hover: tokens.rateEasyHover,
        active: tokens.rateEasyHover,
      },
      color: tokens.onRateEasy,
    }),
  },
];

export const session = style({
  display: "flex",
  flexDirection: "column",
  flex: "1 0 auto",
  width: "100%",
  maxWidth: 600,
  marginInline: "auto",
  paddingInline: 20,
  paddingTop: 20,
});

export const card = style({
  display: "flex",
  flexDirection: "column",
  flex: "1 0 auto",
  gap: 20,
  minHeight: 240,
  marginTop: 20,
  padding: 24,
  borderRadius: 0,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: tokens.borderStrong,
  backgroundColor: tokens.surface,
});

export const cardMeta = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 8,
  minHeight: 28,
});

export const metaRight = style({
  display: "flex",
  alignItems: "center",
  gap: 4,
  flexShrink: 0,
});

export const truncated = style({
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});

const answer = style({
  display: "flex",
  flexDirection: "column",
  gap: 20,
  paddingTop: 20,
  borderTopWidth: 1,
  borderTopStyle: "solid",
  borderTopColor: tokens.borderStrong,
});

export const dock = style({
  position: "sticky",
  bottom: 0,
  backgroundColor: tokens.bg,
  paddingTop: 4,
  paddingBottom: `calc(16px + ${bottomInset})`,
});

export const tabDock = style({
  paddingBottom: { default: `calc(16px + ${bottomInset})`, android: 16 },
});

export const reviewScreen = style({ paddingBottom: 0 });

export const utilityBar = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 8,
  minHeight: 44,
  marginBottom: 4,
});

const ratingGrid = style({
  display: "grid",
  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  gap: 8,
});

const ratingButton = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 4,
  minHeight: 60,
  paddingBlock: 8,
  paddingInline: 4,
  borderRadius: 0,
  borderWidth: 0,
  opacity: { default: 1, disabled: 0.6 },
  transitionProperty: "background-color, opacity",
  transitionDuration: "80ms",
});

const suggested = style({
  outlineWidth: 2,
  outlineStyle: "solid",
  outlineColor: tokens.ink,
  outlineOffset: 2,
});

const intervalText = style({
  fontSize: 13,
  fontWeight: 500,
  lineHeight: "16px",
  fontVariantNumeric: "tabular-nums",
});

export function RatingButtons({
  suggestedRating,
  intervals,
  disabled = false,
  onRate,
}: {
  suggestedRating: number | null;
  intervals?: ReadonlyMap<number, string>;
  disabled?: boolean;
  onRate: (rating: 1 | 2 | 3 | 4) => void;
}) {
  return (
    <div role="group" aria-label="Rate your recall" {...ratingGrid}>
      {RATINGS.map(({ rating, label, tone }) => (
        <button
          key={rating}
          type="button"
          {...style(ratingButton, tone, rating === suggestedRating && suggested)}
          disabled={disabled}
          onClick={() => onRate(rating)}
        >
          <span {...uiStyles.actionLabel}>{label}</span>
          {intervals ? <span {...intervalText}>{intervals.get(rating) ?? "…"}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function prewarmCardAst(source: string) {
  const parsed = parseCard(source);
  if (parsed.math.length > 0) {
    void ensureMathReady().then(() => {
      for (const token of parsed.math) {
        mathTree(token.tex, token.display);
      }
    });
  }
}

export function prefetchItemAssets(item: ReviewQueueItem) {
  if (item.type === "image_occlusion") {
    const content = item.content as ImageOcclusionContent;
    if (content.baseImage) void fetchPrivateMediaDataUrl(content.baseImage).catch(() => {});
    if (content.header) prefetchCardMedia(content.header);
    if (content.extra) prefetchCardMedia(content.extra);
    return;
  }
  prefetchCardMedia(item.front);
  prefetchCardMedia(item.back);
  prewarmCardAst(item.front);
  prewarmCardAst(item.back);
}

export function RevealedAnswer({ children }: { children: ReactNode }) {
  const opacity = useValue(0);
  const translateY = useValue(5);

  useEffect(() => {
    void opacity.setSource(Values.timing(1, { duration: 110 }));
    void translateY.setSource(Values.timing(0, { duration: 110 }));
  }, [opacity, translateY]);

  return (
    <div {...answer} motion={{ opacity, translateY }}>
      {children}
    </div>
  );
}
