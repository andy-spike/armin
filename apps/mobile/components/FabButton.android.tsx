import { style } from "one";
import { hapticAction } from "../lib/haptics";
import { tokens } from "../lib/theme";
import { PlusIcon } from "./Icons";

const fab = style({
  position: "absolute",
  right: 20,
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  height: 56,
  paddingInline: 20,
  borderWidth: 0,
  borderRadius: 0,
  backgroundColor: { default: tokens.accent, active: tokens.accentDeep },
  color: tokens.onAccent,
  fontSize: 17,
  fontWeight: 600,
  lineHeight: "20px",
  whiteSpace: "nowrap",
});

export function FabButton({
  label,
  onPress,
  aboveTabBar = false,
}: {
  label: string;
  onPress: () => void;
  aboveTabBar?: boolean;
}) {
  return (
    <button
      type="button"
      {...fab}
      style={{ bottom: aboveTabBar ? 20 : "calc(20px + env(safe-area-inset-bottom, 0px))" }}
      onClick={() => {
        hapticAction();
        onPress();
      }}
    >
      <PlusIcon size={20} aria-hidden="true" />
      {label}
    </button>
  );
}
