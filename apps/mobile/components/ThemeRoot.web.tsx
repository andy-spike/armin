import { useLayoutEffect, type ReactNode } from "react";
import { MetaTheme } from "one";
import { useSlotTokens, useThemeVariables } from "../lib/appearance";

export function ThemeRoot({ children }: { children: ReactNode }) {
  const { light, dark } = useSlotTokens();
  const variables = useThemeVariables();

  useLayoutEffect(() => {
    const root = document.documentElement;
    const entries = Object.entries(variables);
    for (const [name, value] of entries) root.style.setProperty(name, value);
    return () => {
      for (const [name] of entries) root.style.removeProperty(name);
    };
  }, [variables]);

  return (
    <>
      <MetaTheme lightColor={light.bg} darkColor={dark.bg} />
      {children}
    </>
  );
}
