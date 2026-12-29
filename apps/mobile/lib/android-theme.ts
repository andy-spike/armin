import type { ComponentProps } from "react";
import type { Android } from "one/android";
import { mixColors, type ThemeTokens } from "@armin/core/themes";

type MaterialColorScheme = NonNullable<ComponentProps<typeof Android.MaterialTheme>["colorScheme"]>;

function materialColors(tokens: ThemeTokens, inverse: ThemeTokens) {
  return {
    primary: tokens.accent,
    onPrimary: tokens["on-accent"],
    primaryContainer: tokens.accent,
    onPrimaryContainer: tokens["on-accent"],
    inversePrimary: inverse.accent,
    secondary: tokens.muted,
    onSecondary: tokens.bg,
    secondaryContainer: tokens["surface-sunken"],
    onSecondaryContainer: tokens.ink,
    tertiary: tokens.good,
    onTertiary: tokens.surface,
    tertiaryContainer: tokens["new-bg"],
    onTertiaryContainer: tokens.new,
    background: tokens.bg,
    onBackground: tokens.ink,
    surface: tokens.surface,
    onSurface: tokens.ink,
    surfaceVariant: tokens["surface-sunken"],
    onSurfaceVariant: tokens.muted,
    surfaceTint: tokens.surface,
    inverseSurface: inverse.surface,
    inverseOnSurface: inverse.ink,
    error: tokens.again,
    onError: tokens.surface,
    errorContainer: tokens["relearning-bg"],
    onErrorContainer: tokens.relearning,
    outline: tokens["ui-3"],
    outlineVariant: tokens.border,
    scrim: "#000000",
    surfaceBright: tokens.surface,
    surfaceDim: tokens["bg-2"],
    surfaceContainerLowest: tokens.surface,
    surfaceContainerLow: tokens.surface,
    surfaceContainer: tokens.surface,
    surfaceContainerHigh: mixColors(tokens.surface, tokens["surface-sunken"], 0.5),
    surfaceContainerHighest: tokens["surface-sunken"],
  };
}

export function materialColorScheme(light: ThemeTokens, dark: ThemeTokens): MaterialColorScheme {
  return { light: materialColors(light, dark), dark: materialColors(dark, light) };
}
