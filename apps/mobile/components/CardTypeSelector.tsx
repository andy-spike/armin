import { style } from "one";
import { hapticSelect } from "../lib/haptics";
import { tokens } from "../lib/theme";

export type CardTypeOption<T extends string = string> = {
  value: T;
  label: string;
};

const segmented = style({
  display: "grid",
  gap: 2,
  padding: 2,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: tokens.border,
  backgroundColor: tokens.surfaceSunken,
});

const segment = style({
  minHeight: 40,
  paddingInline: 6,
  paddingBlock: 8,
  borderRadius: 0,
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
  borderColor: tokens.borderStrong,
  backgroundColor: tokens.surface,
  color: tokens.ink,
});

export function CardTypeSelector<T extends string>({
  options,
  value,
  label = "Card type",
  onChange,
}: {
  options: readonly CardTypeOption<T>[];
  value: T;
  label?: string;
  onChange: (next: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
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
            onClick={() => {
              hapticSelect();
              onChange(option.value);
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
