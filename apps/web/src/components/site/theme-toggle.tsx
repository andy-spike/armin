import { Moon, Sun } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { useTheme } from "@/theme/theme-provider";

export function ThemeToggle() {
  const { appearance, resolved, setAppearance } = useTheme();
  const next = resolved.scheme === "light" ? "dark" : "light";
  return (
    <Tooltip content={next === "dark" ? "Dark mode" : "Light mode"} side="bottom">
      <button
        type="button"
        className="site-theme"
        aria-label="Switch between light and dark"
        onClick={() => void setAppearance({ ...appearance, mode: next }).catch(() => undefined)}
      >
        <Moon aria-hidden className="site-moon" />
        <Sun aria-hidden className="site-sun" />
      </button>
    </Tooltip>
  );
}
