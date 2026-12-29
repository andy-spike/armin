import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Tooltip } from "@/components/ui/tooltip";
import { formatBinding } from "@/lib/keybindings/keys";
import { cn } from "@/lib/utils";
import type { Grade } from "@/types/view-models";
import { RATINGS, RATING_COMMANDS, ShortcutLabel } from "./parts";

const barKbd = "border-current/35 bg-transparent text-current shadow-none max-sm:hidden";

export function AnswerBar({
  keymap,
  flipped,
  reviewed,
  isTypeAnswer,
  isCorrect,
  canGoBack,
  canGoForward,
  rateDisabled,
  showIntervals,
  intervalLabels,
  onPrev,
  onNext,
  onReveal,
  onRate,
}: {
  keymap: Record<string, string | undefined>;
  flipped: boolean;
  reviewed: boolean;
  isTypeAnswer: boolean;
  isCorrect: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  rateDisabled: boolean;
  showIntervals: boolean;
  intervalLabels: Map<Grade, string>;
  onPrev: () => void;
  onNext: () => void;
  onReveal: () => void;
  onRate: (grade: Grade) => void;
}) {
  const keyLabel = (commandId: string) => formatBinding(keymap[commandId] ?? "");

  return (
    <div className="shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-5">
      {reviewed && (
        <p className="mb-3 text-center text-sm text-muted">
          Already reviewed. Use Undo to change your last answer.
        </p>
      )}
      <div className="flex h-14 items-stretch gap-2">
        <Tooltip content={<ShortcutLabel label="Previous card" binding={keymap["review.prev"]} />}>
          <Button
            variant="outline"
            size="lg"
            className="h-full w-12 shrink-0 px-0"
            disabled={!canGoBack}
            onClick={onPrev}
            data-testid="review-prev"
            aria-label="Previous review unit"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </Tooltip>

        <div className="min-w-0 flex-1">
          {!flipped ? (
            <Button
              size="lg"
              className="h-full w-full"
              data-testid="review-reveal"
              onClick={onReveal}
            >
              <span className="action-label">{isTypeAnswer ? "Check answer" : "Show answer"}</span>
              <Kbd className={cn("ml-1", barKbd)}>
                {isTypeAnswer ? "Enter" : keyLabel("review.flip")}
              </Kbd>
            </Button>
          ) : (
            <div className="grid h-full grid-cols-4 gap-2">
              {RATINGS.map((r) => (
                <button
                  key={r.grade}
                  data-testid={`review-rate-${r.label.toLowerCase()}`}
                  onClick={() => onRate(r.grade)}
                  disabled={rateDisabled}
                  className={cn(
                    "flex h-full min-w-0 flex-col items-center justify-center gap-0.5 px-1 transition-[background-color,opacity] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:cursor-default disabled:opacity-60 sm:px-3",
                    r.bg,
                    isTypeAnswer && ((isCorrect && r.grade === 3) || (!isCorrect && r.grade === 1))
                      ? "ring-2 ring-ink ring-offset-2 ring-offset-bg"
                      : undefined,
                  )}
                >
                  <span className="action-label flex items-center gap-1.5">
                    {r.label}
                    <Kbd className={barKbd}>{keyLabel(RATING_COMMANDS[r.grade])}</Kbd>
                  </span>
                  {showIntervals && (
                    <span className="text-xs leading-none font-medium tabular-nums">
                      {intervalLabels.get(r.grade) ?? "…"}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <Tooltip content={<ShortcutLabel label="Next card" binding={keymap["review.next"]} />}>
          <Button
            variant="outline"
            size="lg"
            className="h-full w-12 shrink-0 px-0"
            disabled={!canGoForward}
            onClick={onNext}
            data-testid="review-next"
            aria-label="Next review unit"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </Tooltip>
      </div>
    </div>
  );
}
