import { style } from "one";
import { tokens } from "../lib/theme";

export type StateFilterOption = {
  value: number | undefined;
  label: string;
};

const filterRow = style({
  display: "flex",
  gap: 8,
  marginInline: -20,
  marginTop: 6,
  marginBottom: 6,
  paddingInline: 20,
  overflowX: "auto",
  scrollbarWidth: "none",
});

const filterButton = style({
  display: "flex",
  alignItems: "center",
  flexShrink: 0,
  minHeight: 46,
  padding: 0,
  borderWidth: 0,
  backgroundColor: "transparent",
});

const filterPill = style({
  paddingInline: 12,
  paddingBlock: 6,
  borderRadius: 999,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: tokens.ui3,
  color: tokens.muted,
  fontSize: 14,
  fontWeight: 500,
  lineHeight: "20px",
  whiteSpace: "nowrap",
});

const filterPillActive = style({
  borderColor: tokens.accent,
  backgroundColor: tokens.accentTint,
  color: tokens.accentDeep,
});

export function StateFilterRow({
  options,
  value,
  onChange,
}: {
  options: readonly StateFilterOption[];
  value: number | undefined;
  onChange: (next: number | undefined) => void;
}) {
  return (
    <div role="group" aria-label="Filter by state" {...filterRow}>
      {options.map((filter) => {
        const active = value === filter.value;
        return (
          <button
            key={filter.label}
            type="button"
            aria-pressed={active}
            {...filterButton}
            onClick={() => onChange(filter.value)}
          >
            <span {...style(filterPill, active && filterPillActive)}>{filter.label}</span>
          </button>
        );
      })}
    </div>
  );
}
