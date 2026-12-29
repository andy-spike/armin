import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { plural } from "@/lib/utils";
import type { FlashcardDeleteConsequences } from "@/types/view-models";

const REVIEW_DATE_FORMAT = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

function reviewHistoryLine(consequences: FlashcardDeleteConsequences) {
  if (consequences.reviewLogCount === 0) return "It has no review history yet.";
  const units = plural(consequences.reviewUnitCount, "review unit");
  const first = consequences.firstReviewAt && REVIEW_DATE_FORMAT.format(consequences.firstReviewAt);
  const last = consequences.lastReviewAt && REVIEW_DATE_FORMAT.format(consequences.lastReviewAt);
  let span = "";
  if (first && last) span = first === last ? ` (${first})` : ` (${first} to ${last})`;
  return `${plural(consequences.reviewLogCount, "review")} across ${units} will be deleted${span}.`;
}

function dependentsLine(count: number) {
  if (count === 0) return "No other cards depend on it.";
  return count === 1
    ? "1 card depends on it and may unlock."
    : `${count} cards depend on it and may unlock.`;
}

export function DeleteConsequencesList({
  consequences,
  unavailable,
}: {
  consequences: FlashcardDeleteConsequences | null;
  unavailable: boolean;
}) {
  return (
    <ul className="space-y-1 border border-border bg-surface-sunken p-3">
      <li>
        {unavailable
          ? "Couldn’t check which cards depend on it."
          : consequences
            ? dependentsLine(consequences.dependentCount)
            : "Checking which cards depend on it…"}
      </li>
      <li>
        {unavailable
          ? "Couldn’t load its review history."
          : consequences
            ? reviewHistoryLine(consequences)
            : "Loading review history…"}
      </li>
    </ul>
  );
}

export function DeleteFlashcardDialog({
  open,
  preview = "",
  consequences,
  consequencesUnavailable,
  waitForConsequences,
  pending = false,
  onClose,
  onConfirm,
  onArchiveInstead,
}: {
  open: boolean;
  preview?: string;
  consequences: FlashcardDeleteConsequences | null;
  consequencesUnavailable: boolean;
  waitForConsequences: boolean;
  pending?: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onArchiveInstead?: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Delete flashcard?"
      description={
        preview
          ? `“${preview.length > 100 ? `${preview.slice(0, 100)}…` : preview}” will be permanently deleted.`
          : "This flashcard will be permanently deleted."
      }
    >
      <div className="space-y-3 text-sm text-muted">
        <p>
          Its review units and review history go with it.{" "}
          {onArchiveInstead
            ? "Archive it instead to set it aside and keep everything."
            : "To set it aside and keep everything, archive it from the deck or Browse."}
        </p>
        <DeleteConsequencesList consequences={consequences} unavailable={consequencesUnavailable} />
      </div>
      <div className="mt-5 flex flex-wrap justify-end gap-2 pt-1">
        <Button variant="ghost" autoFocus onClick={onClose}>
          Cancel
        </Button>
        {onArchiveInstead && (
          <Button disabled={pending} onClick={onArchiveInstead}>
            Archive instead
          </Button>
        )}
        <Button
          variant="destructive"
          disabled={waitForConsequences && !consequences}
          busy={pending}
          onClick={onConfirm}
        >
          Delete flashcard
        </Button>
      </div>
    </Dialog>
  );
}
