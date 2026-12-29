import { useMemo, useSyncExternalStore } from "react";
import { One, setUserScheme, useUserScheme } from "one";
import {
  ARMIN_DARK_TOKENS,
  ARMIN_LIGHT_TOKENS,
  DEFAULT_APPEARANCE,
  appearanceProblem,
  currentAppearance,
  resolvedTokens,
  resolveSlot,
  type Appearance,
  type ThemeTokenName,
  type ThemeTokens,
} from "@armin/core/themes";
import { convexSiteUrl, storagePrefixFor } from "./env";

const STORAGE_KEY = `${storagePrefixFor(convexSiteUrl)}_appearance`;

const listeners = new Set<() => void>();
let current: Appearance | null = null;

function readStored() {
  try {
    const raw = One.Storage.getItem(STORAGE_KEY);
    const stored = raw ? (JSON.parse(raw) as Appearance) : null;
    if (stored && Array.isArray(stored.customThemes) && !appearanceProblem(stored)) {
      return currentAppearance(stored);
    }
  } catch {}
  return DEFAULT_APPEARANCE;
}

function getAppearance() {
  current ??= readStored();
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function restoreScheme() {
  setUserScheme(getAppearance().mode);
}

export function applyAppearance(next: Appearance) {
  const serialized = JSON.stringify(next);
  if (JSON.stringify(getAppearance()) === serialized) return;
  current = next;
  try {
    One.Storage.setItem(STORAGE_KEY, serialized);
  } catch {}
  setUserScheme(next.mode);
  for (const listener of listeners) listener();
}

export function resetThemes() {
  applyAppearance({ ...DEFAULT_APPEARANCE, mode: getAppearance().mode });
}

export function useAppearance() {
  return useSyncExternalStore(subscribe, getAppearance, () => DEFAULT_APPEARANCE);
}

export function useSlotTokens() {
  const appearance = useAppearance();
  return useMemo(
    () => ({
      light: resolvedTokens(resolveSlot(appearance, "light")),
      dark: resolvedTokens(resolveSlot(appearance, "dark")),
    }),
    [appearance],
  );
}

export function useThemeTokens() {
  const { value } = useUserScheme();
  return useSlotTokens()[value];
}

function outlineColor(tokens: ThemeTokens) {
  return tokens["shadow-overlay"].slice(tokens["shadow-overlay"].lastIndexOf(" ") + 1);
}

export function useThemeVariables() {
  const { light, dark } = useSlotTokens();
  return useMemo(() => {
    const variables: Record<`--armin-${string}`, string> = {};
    if (light === ARMIN_LIGHT_TOKENS && dark === ARMIN_DARK_TOKENS) return variables;
    for (const name of Object.keys(light) as ThemeTokenName[]) {
      if (name === "shadow-overlay") continue;
      variables[`--armin-${name}`] = `light-dark(${light[name]}, ${dark[name]})`;
    }
    variables["--armin-outline"] = `light-dark(${outlineColor(light)}, ${outlineColor(dark)})`;
    return variables;
  }, [light, dark]);
}
