import { useSystemScheme } from "one";
import { Android } from "one/android";
import { tabBarColors } from "../lib/theme";

export function LoadingSpinner() {
  const colors = tabBarColors[useSystemScheme()];

  return (
    <Android.CircularProgressIndicator
      color={colors.accent}
      strokeWidth={3}
      style={{ width: 28, height: 28 }}
    />
  );
}
