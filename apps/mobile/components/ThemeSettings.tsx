import { AppDialog } from "./AppDialog";
import { useState } from "react";
import { style } from "one";
import { Dialog } from "one/ui";
import {
  BUILT_IN_THEMES,
  findTheme,
  resolveSlot,
  themeScheme,
  type Appearance,
  type ThemeMode,
  type ThemeScheme,
  type ThemeSeeds,
} from "@armin/core/themes";
import { useAppearance } from "../lib/appearance";
import { errorMessage } from "../lib/format";
import { hapticSelect } from "../lib/haptics";
import { tokens, uiStyles } from "../lib/theme";
import { useSaveAppearance } from "./AppearanceSync";
import { Button } from "./Button";
import { CardTypeSelector } from "./CardTypeSelector";
import { CheckIcon } from "./Icons";

const MODES: { value: ThemeMode; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

const SLOTS: { scheme: ThemeScheme; label: string; title: string }[] = [
  { scheme: "light", label: "Light theme", title: "Choose a light theme" },
  { scheme: "dark", label: "Dark theme", title: "Choose a dark theme" },
];

const RATING_SEEDS = ["again", "hard", "good", "easy"] as const;

const themeRow = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  width: "100%",
  minHeight: 48,
  paddingBlock: 10,
  paddingInline: 16,
  borderWidth: 0,
  borderBottomWidth: 1,
  borderStyle: "solid",
  borderColor: tokens.border,
  borderRadius: 0,
  backgroundColor: { default: tokens.surface, active: tokens.surfaceSunken },
  color: tokens.ink,
  fontSize: 16,
  lineHeight: "22px",
  textAlign: "left",
});

const themeName = style({
  display: "flex",
  alignItems: "center",
  gap: 10,
  minWidth: 0,
});

const swatch = style({
  display: "inline-flex",
  flexDirection: "column",
  flexShrink: 0,
  width: 36,
  height: 22,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: tokens.borderStrong,
});

const swatchText = style({
  flex: 1,
  paddingInlineStart: 5,
  fontSize: 12,
  fontWeight: 600,
  lineHeight: "16px",
});

const swatchRatings = style({ display: "flex", height: 4 });

const themeList = style({
  maxHeight: "55vh",
  overflowY: "auto",
});

function ThemeSwatch({ seeds }: { seeds: ThemeSeeds }) {
  return (
    <span
      aria-hidden="true"
      {...swatch}
      style={{ backgroundColor: seeds.background, color: seeds.text }}
    >
      <span {...swatchText}>Aa</span>
      <span {...swatchRatings}>
        {RATING_SEEDS.map((key) => (
          <span key={key} style={{ flex: 1, backgroundColor: seeds[key] }} />
        ))}
      </span>
    </span>
  );
}

export function ThemeSettings() {
  const appearance = useAppearance();
  const save = useSaveAppearance();
  const [picking, setPicking] = useState<ThemeScheme>("light");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedId = (scheme: ThemeScheme) => resolveSlot(appearance, scheme).id;

  const update = async (changes: Partial<Appearance>) => {
    setError(null);
    try {
      await save({ ...appearance, ...changes });
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 10 }}>
      <CardTypeSelector
        label="Theme mode"
        options={MODES}
        value={appearance.mode}
        onChange={(mode) => void update({ mode })}
      />
      <div {...uiStyles.ruledList}>
        {SLOTS.map(({ scheme, label }) => {
          const theme = findTheme(appearance, selectedId(scheme));
          return (
            <button
              key={scheme}
              type="button"
              {...themeRow}
              onClick={() => {
                hapticSelect();
                setPicking(scheme);
                setOpen(true);
              }}
            >
              <span {...uiStyles.mutedText}>{label}</span>
              {theme ? (
                <span {...themeName}>
                  {theme.name}
                  <ThemeSwatch seeds={theme.seeds} />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <p {...uiStyles.metaText}>Themes sync with the web app, where you can also make your own.</p>
      {error ? (
        <p role="alert" {...uiStyles.errorText}>
          {error}
        </p>
      ) : null}

      <AppDialog open={open} onOpenChange={setOpen}>
        <Dialog.Title {...uiStyles.sectionHeading}>
          {SLOTS.find((slot) => slot.scheme === picking)?.title}
        </Dialog.Title>
        <div {...style(uiStyles.ruledList, themeList)}>
          {[...BUILT_IN_THEMES, ...appearance.customThemes]
            .filter((theme) => themeScheme(theme.seeds) === picking)
            .map((theme) => {
              const selected = theme.id === selectedId(picking);
              return (
                <button
                  key={theme.id}
                  type="button"
                  aria-pressed={selected}
                  {...themeRow}
                  onClick={() => {
                    hapticSelect();
                    setOpen(false);
                    void update({
                      [picking === "light" ? "lightTheme" : "darkTheme"]: theme.id,
                    });
                  }}
                >
                  <span {...themeName}>
                    <ThemeSwatch seeds={theme.seeds} />
                    {theme.name}
                  </span>
                  {selected ? <CheckIcon size={18} aria-hidden="true" /> : null}
                </button>
              );
            })}
        </div>
        <div {...uiStyles.dialogActions}>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancel
          </Button>
        </div>
      </AppDialog>
    </div>
  );
}
