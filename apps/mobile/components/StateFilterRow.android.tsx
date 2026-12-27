import { style, useSystemScheme } from "one";
import { Android } from "one/android";
import { hapticSelect } from "../lib/haptics";
import type { StateFilterOption } from "./StateFilterRow";

const rowWrap = style({
  marginInline: -20,
  marginTop: 8,
  marginBottom: 8,
});

const chipPalette = {
  light: {
    containerColor: "#fffcf0",
    labelColor: "#575653",
    selectedContainerColor: "#ddf1e4",
    selectedLabelColor: "#1a5b56",
    selectedLeadingIconColor: "#1c6c66",
    borderColor: "#cecdc3",
    selectedBorderColor: "#1c6c66",
  },
  dark: {
    containerColor: "#100f0f",
    labelColor: "#878580",
    selectedContainerColor: "#101f1d",
    selectedLabelColor: "#5abdac",
    selectedLeadingIconColor: "#3aa99f",
    borderColor: "#403e3c",
    selectedBorderColor: "#3aa99f",
  },
};

export function StateFilterRow({
  options,
  value,
  onChange,
}: {
  options: readonly StateFilterOption[];
  value: number | undefined;
  onChange: (next: number | undefined) => void;
}) {
  const palette = chipPalette[useSystemScheme()];

  return (
    <div {...rowWrap}>
      <Android.LazyRow
        verticalAlignment="center"
        horizontalArrangement={{ spacedBy: 8 }}
        contentPadding={{ start: 20, end: 20 }}
        style={{ height: 48, width: "100%" }}
        composeStyle={{ fillMaxWidth: true }}
      >
        {options.map((filter) => {
          const selected = value === filter.value;
          return (
            <Android.FilterChip
              key={filter.label}
              selected={selected}
              border={{
                width: 1,
                color: selected ? palette.selectedBorderColor : palette.borderColor,
              }}
              colors={{
                containerColor: palette.containerColor,
                labelColor: palette.labelColor,
                selectedContainerColor: palette.selectedContainerColor,
                selectedLabelColor: palette.selectedLabelColor,
                selectedLeadingIconColor: palette.selectedLeadingIconColor,
              }}
              onClick={() => {
                hapticSelect();
                onChange(filter.value);
              }}
            >
              {selected ? (
                <Android.FilterChip.LeadingIcon>
                  <Android.Icon name="check" size={16} />
                </Android.FilterChip.LeadingIcon>
              ) : null}
              <Android.FilterChip.Label>
                <Android.Text text={filter.label} fontSize={14} fontWeight="medium" />
              </Android.FilterChip.Label>
            </Android.FilterChip>
          );
        })}
      </Android.LazyRow>
    </div>
  );
}
