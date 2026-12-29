import { style } from "one";
import { tokens } from "../lib/theme";

const progressTrack = style({
  height: 4,
  marginTop: 12,
  backgroundColor: tokens.border,
  overflow: "hidden",
});

const progressFill = style({
  height: 4,
  backgroundColor: tokens.accent,
  transitionProperty: "width",
  transitionDuration: { default: "240ms", "reduced-motion": "0ms" },
  transitionTimingFunction: "cubic-bezier(0.25, 1, 0.5, 1)",
});

export function ProgressBar({ ratio, value, max }: { ratio: number; value: number; max: number }) {
  return (
    <div
      role="progressbar"
      aria-label="Session progress"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      {...progressTrack}
    >
      <div {...progressFill} style={{ width: `${Math.max(0, Math.min(1, ratio)) * 100}%` }} />
    </div>
  );
}
