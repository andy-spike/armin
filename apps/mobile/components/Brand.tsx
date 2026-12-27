import { tokens } from "../lib/theme";
import { markEdges, markNodes, markStroke, wordmarkPath, wordmarkViewBox } from "./brand-paths";

const [, , wordmarkWidth, wordmarkHeight] = wordmarkViewBox.split(" ").map(Number);

export function ArminMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <path
        d={markEdges}
        fill="none"
        stroke={tokens.ink}
        strokeWidth={markStroke}
        strokeLinecap="round"
      />
      {markNodes.map((node) => (
        <circle
          key={`${node.cx}-${node.cy}`}
          cx={node.cx}
          cy={node.cy}
          r={node.r}
          fill={node.goal ? tokens.accent : tokens.ink}
        />
      ))}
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
