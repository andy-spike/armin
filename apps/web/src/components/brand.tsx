import { cn } from "@/lib/utils";
import { markPath, wordmarkPath, wordmarkViewBox } from "./brand-paths";

export function ArminMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={cn("shrink-0", className)} aria-hidden>
      <path d={markPath} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}

export function ArminWordmark({ className }: { className?: string }) {
  return (
    <svg
      viewBox={wordmarkViewBox}
      role="img"
      aria-label="Armin"
      className={cn("h-[0.95em] w-auto shrink-0 -translate-y-[0.08em]", className)}
    >
      <path d={wordmarkPath} fill="currentColor" />
    </svg>
  );
}
