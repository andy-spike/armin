import { tokens } from "../lib/theme";
import { markPath, wordmarkPath, wordmarkViewBox } from "./brand-paths";

const [, , wordmarkWidth, wordmarkHeight] = wordmarkViewBox.split(" ").map(Number);

export function ArminMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <path d={markPath} fill={tokens.ink} fillRule="evenodd" />
    </svg>
  );
}

export function ArminWordmark({ height = 22 }: { height?: number }) {
  return (
    <svg
      width={Math.round((height * wordmarkWidth) / wordmarkHeight)}
      height={height}
      viewBox={wordmarkViewBox}
      role="img"
      aria-label="Armin"
    >
      <path d={wordmarkPath} fill={tokens.ink} />
    </svg>
  );
}
