import { useSystemScheme } from "one";
import { Android } from "one/android";
import { hapticSelect } from "../lib/haptics";
import type { CardTypeOption } from "./CardTypeSelector";

const segmentPalette = {
  light: {
    activeContainerColor: "#ddf1e4",
    activeContentColor: "#1a5b56",
    activeBorderColor: "#1c6c66",
    inactiveContainerColor: "#fffcf0",
    inactiveContentColor: "#575653",
    inactiveBorderColor: "#cecdc3",
  },
  dark: {
    activeContainerColor: "#101f1d",
    activeContentColor: "#5abdac",
    activeBorderColor: "#3aa99f",
    inactiveContainerColor: "#100f0f",
    inactiveContentColor: "#878580",
    inactiveBorderColor: "#403e3c",
  },
};

export function CardTypeSelector<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly CardTypeOption<T>[];
  value: T;
  onChange: (next: T) => void;
}) {
  const colors = segmentPalette[useSystemScheme()];

  return (
    <Android.SingleChoiceSegmentedButtonRow
      accessibilityLabel="Card type"
      style={{ width: "100%", height: 44 }}
      composeStyle={{ fillMaxWidth: true }}
    >
      {options.map((option) => (
        <Android.SegmentedButton
          key={option.value}
          selected={value === option.value}
          colors={colors}
          onClick={() => {
            hapticSelect();
            onChange(option.value);
          }}
        >
          <Android.Text text={option.label} fontSize={14} fontWeight="medium" maxLines={1} />
        </Android.SegmentedButton>
      ))}
    </Android.SingleChoiceSegmentedButtonRow>
  );
}
