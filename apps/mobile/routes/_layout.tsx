import "../styles/theme.css";
import { Stack } from "one";
import { Android } from "one/android";
import { arminMaterialColorScheme } from "../lib/android-theme";
import { AppProviders } from "../lib/convex";

export default function Layout() {
  return (
    <Android.MaterialTheme colorScheme={arminMaterialColorScheme}>
      <AppProviders>
        <Stack screenOptions={{ headerShown: false, animation: "default" }}>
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
      </AppProviders>
    </Android.MaterialTheme>
  );
}
