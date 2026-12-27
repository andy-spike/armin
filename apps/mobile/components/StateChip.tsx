import { style } from "one";
import { stateTone } from "../lib/format";

const chip = style({
  display: "inline-flex",
  alignItems: "center",
  flexShrink: 0,
  borderRadius: 6,
  paddingBlock: 2,
  paddingInline: 8,
  fontSize: 12,
  fontWeight: 500,
  lineHeight: "18px",
  whiteSpace: "nowrap",
});

export function StateChip({
  state,
  locked,
  archived,
}: {
  state: number;
  locked?: boolean;
  archived?: boolean;
}) {
  const tone = stateTone(state, locked, archived);
  return (
    <span {...chip} style={{ backgroundColor: tone.bg, color: tone.fg }}>
      {tone.label}
    </span>
  );
}
