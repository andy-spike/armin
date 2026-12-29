import { Android } from "one/android";
import { useThemeTokens } from "../lib/appearance";

export function LoadingSpinner() {
  const colors = useThemeTokens();

  return (
    <Android.CircularProgressIndicator
      color={colors.accent}
      strokeWidth={3}
      style={{ width: 28, height: 28 }}
    />
  );
}
