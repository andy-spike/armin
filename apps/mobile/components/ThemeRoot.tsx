import type { ReactNode } from "react";
import { useThemeVariables } from "../lib/appearance";

export function ThemeRoot({ children }: { children: ReactNode }) {
  return <div style={{ display: "contents", ...useThemeVariables() }}>{children}</div>;
}
