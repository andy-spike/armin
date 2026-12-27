import { style } from "one";
import { tokens } from "../lib/theme";

const bar = style({
  display: "flex",
  gap: 4,
  height: 4,
  marginTop: 12,
});

const indicator = style({
  flexBasis: 0,
  minWidth: 4,
  height: 4,
  borderRadius: 2,
  backgroundColor: tokens.accent,
});

const track = style({
  display: "flex",
  justifyContent: "flex-end",
  flexBasis: 0,
  minWidth: 4,
  height: 4,
  borderRadius: 2,
  backgroundColor: tokens.ui2,
});

const stop = style({
  width: 4,
  height: 4,
  borderRadius: 2,
  backgroundColor: tokens.accent,
});

export function ProgressBar({ ratio, value, max }: { ratio: number; value: number; max: number }) {
  const clamped = Math.max(0, Math.min(1, ratio));

  return (
    <div
      role="progressbar"
      aria-label="Session progress"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      {...bar}
    >
      {clamped > 0 ? <div {...indicator} style={{ flexGrow: clamped }} /> : null}
      {clamped < 1 ? (
        <div {...track} style={{ flexGrow: 1 - clamped }}>
          <div {...stop} />
        </div>
      ) : null}
    </div>
  );
}
