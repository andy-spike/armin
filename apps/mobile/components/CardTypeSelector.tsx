import { style } from "one";
import { tokens } from "../lib/theme";

export type CardTypeOption<T extends string = string> = {
  value: T;
  label: string;
};

const segmented = style({
  display: "grid",
  gap: 2,
  padding: 3,
  borderRadius: 10,
  backgroundColor: tokens.bg2,
});

const segment = style({
  minHeight: 40,
  paddingInline: 6,
  paddingBlock: 8,
  borderRadius: 8,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: "transparent",
  backgroundColor: "transparent",
  color: tokens.muted,
  fontSize: 14,
  fontWeight: 500,
  lineHeight: "20px",
});

const segmentActive = style({
  borderColor: tokens.ui3,
  backgroundColor: tokens.paper,
  color: tokens.ink,
});

export function CardTypeSelector<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly CardTypeOption<T>[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Card type"
      {...segmented}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            {...style(segment, active && segmentActive)}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
