import "../styles/theme.css";
import { useMemo } from "react";
import { SchemeProvider, Stack } from "one";
import { Android } from "one/android";
import { DialogStage } from "../components/DialogStage";
import { ThemeRoot } from "../components/ThemeRoot";
import { materialColorScheme } from "../lib/android-theme";
import { useSlotTokens } from "../lib/appearance";
import { AppProviders } from "../lib/convex";

export { ScreenError as ErrorBoundary } from "../components/ScreenError";

export default function Layout() {
  const { light, dark } = useSlotTokens();
  const colorScheme = useMemo(() => materialColorScheme(light, dark), [light, dark]);

  return (
    <SchemeProvider>
      <Android.MaterialTheme colorScheme={colorScheme}>
        <AppProviders>
          <ThemeRoot>
            <DialogStage>
              <Stack
                screenOptions={{
                  headerShown: false,
                  animation: "default",
                }}
              >
                <Stack.Screen name="(tabs)" options={{ animation: "fade", inactive: "keep" }} />
                <Stack.Screen name="sign-in" options={{ animation: "fade" }} />
                <Stack.Screen name="sign-up" options={{ animation: "default" }} />
                <Stack.Screen name="forgot-password" options={{ animation: "default" }} />
                <Stack.Screen name="reset-password" options={{ animation: "default" }} />
                <Stack.Screen name="deck/[id]" options={{ animation: "default" }} />
                <Stack.Screen name="review/[deckId]" options={{ animation: "slide_from_bottom" }} />
                <Stack.Screen name="cram/[deckId]" options={{ animation: "slide_from_bottom" }} />
                <Stack.Screen name="settings" options={{ animation: "slide_from_right" }} />
              </Stack>
            </DialogStage>
          </ThemeRoot>
        </AppProviders>
      </Android.MaterialTheme>
    </SchemeProvider>
  );
}
