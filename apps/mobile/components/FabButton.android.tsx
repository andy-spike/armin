import { style, useSystemScheme } from "one";
import { Android } from "one/android";
import { hapticAction } from "../lib/haptics";
import { tabBarColors } from "../lib/theme";

const fabAnchor = style({
  position: "absolute",
  right: 20,
  bottom: 20,
  zIndex: 20,
  display: "flex",
  whiteSpace: "nowrap",
});

const fabAnchorWithSafeArea = style({
  position: "absolute",
  right: 20,
  bottom: "calc(20px + env(safe-area-inset-bottom, 0px))",
  zIndex: 20,
  display: "flex",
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
  const scheme = useSystemScheme();
  const colors = tabBarColors[scheme];
  const fabWidth = Math.max(140, 74 + label.length * 9);

  return (
    <div
      {...(aboveTabBar ? fabAnchor : fabAnchorWithSafeArea)}
      style={{ width: fabWidth, height: 56 }}
    >
      <Android.ExtendedFloatingActionButton
        expanded
        containerColor={colors.accent}
        accessibilityLabel={label}
        style={{ width: fabWidth, height: 56 }}
        composeStyle={{ width: fabWidth, height: 56 }}
        onClick={() => {
          hapticAction();
          onPress();
        }}
      >
        <Android.ExtendedFloatingActionButton.Icon>
          <Android.Icon name="add" size={22} composeStyle={{ foregroundColor: colors.paper }} />
        </Android.ExtendedFloatingActionButton.Icon>
        <Android.ExtendedFloatingActionButton.Text>
          <Android.Text
            text={label}
            fontSize={15}
            fontWeight="medium"
            maxLines={1}
            composeStyle={{ foregroundColor: colors.paper }}
          />
        </Android.ExtendedFloatingActionButton.Text>
      </Android.ExtendedFloatingActionButton>
    </div>
  );
}
