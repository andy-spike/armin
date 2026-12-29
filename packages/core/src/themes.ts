export const THEME_SEED_KEYS = [
  "background",
  "text",
  "accent",
  "again",
  "hard",
  "good",
  "easy",
] as const;

export type ThemeSeedKey = (typeof THEME_SEED_KEYS)[number];
export type ThemeSeeds = Record<ThemeSeedKey, string>;
export type ThemeScheme = "light" | "dark";
export type ThemeMode = ThemeScheme | "system";

export type ThemeDefinition = {
  id: string;
  name: string;
  seeds: ThemeSeeds;
  highContrast?: boolean;
};

export type CustomTheme = { id: string; name: string; seeds: ThemeSeeds };

export type Appearance = {
  mode: ThemeMode;
  lightTheme: string;
  darkTheme: string;
  customThemes: CustomTheme[];
};

export const MAX_CUSTOM_THEMES = 20;
export const MAX_THEME_NAME_LENGTH = 40;
export const ARMIN_LIGHT_ID = "armin-light";
export const ARMIN_DARK_ID = "armin-dark";

const RETIRED_THEME_IDS: Record<string, string> = {
  "flexoki-light": ARMIN_LIGHT_ID,
  "flexoki-dark": ARMIN_DARK_ID,
};

export const DEFAULT_APPEARANCE: Appearance = {
  mode: "system",
  lightTheme: ARMIN_LIGHT_ID,
  darkTheme: ARMIN_DARK_ID,
  customThemes: [],
};

const ARMIN_THEMES: ThemeDefinition[] = [
  {
    id: ARMIN_LIGHT_ID,
    name: "Armin Light",
    seeds: {
      background: "#eceeed",
      text: "#141414",
      accent: "#141414",
      again: "#ff2e88",
      hard: "#ffe100",
      good: "#0a6cff",
      easy: "#c9ccca",
    },
  },
  {
    id: ARMIN_DARK_ID,
    name: "Armin Dark",
    seeds: {
      background: "#141414",
      text: "#f2f4f3",
      accent: "#f2f4f3",
      again: "#ff2e88",
      hard: "#ffe100",
      good: "#0a6cff",
      easy: "#c9ccca",
    },
  },
];

const ARMIN_RATING_TOKENS = {
  "rate-again": "#ff2e88",
  "rate-again-hover": "#ff5ca2",
  "on-rate-again": "#141414",
  "rate-hard": "#ffe100",
  "rate-hard-hover": "#ffec5c",
  "on-rate-hard": "#141414",
  "rate-good": "#0a6cff",
  "rate-good-hover": "#0058dc",
  "on-rate-good": "#ffffff",
  "rate-easy": "#c9ccca",
  "rate-easy-hover": "#dfe2e0",
  "on-rate-easy": "#141414",
};

export const ARMIN_LIGHT_TOKENS = {
  bg: "#eceeed",
  "bg-2": "#e1e4e2",
  surface: "#ffffff",
  "surface-sunken": "#e1e4e2",
  border: "#cfd3d1",
  "border-strong": "#aeb3b0",
  "ui-3": "#7b817e",
  ink: "#141414",
  muted: "#4b504d",
  faint: "#5c615e",
  accent: "#141414",
  "accent-deep": "#c4004f",
  "accent-tint": "#ffdcea",
  "on-accent": "#ffffff",
  due: "#ff2e88",
  "due-hover": "#ff5ca2",
  "on-due": "#141414",
  again: "#c4004f",
  "again-deep": "#9c003f",
  hard: "#6f5a00",
  "hard-deep": "#554500",
  good: "#0050cc",
  "good-deep": "#003e9e",
  easy: "#4b504d",
  "easy-deep": "#141414",
  new: "#0048b8",
  "new-mark": "#0a6cff",
  "new-bg": "#dbe7ff",
  learning: "#141414",
  "learning-mark": "#141414",
  "learning-bg": "#c9ccca",
  review: "#141414",
  "review-mark": "#ffe100",
  "review-bg": "#fff09a",
  relearning: "#a80044",
  "relearning-mark": "#ff2e88",
  "relearning-bg": "#ffdcea",
  "shadow-overlay": "0 0 0 1px #141414",
  ...ARMIN_RATING_TOKENS,
};

export type ThemeTokenName = keyof typeof ARMIN_LIGHT_TOKENS;
export type ThemeTokens = Record<ThemeTokenName, string>;

export const ARMIN_DARK_TOKENS: ThemeTokens = {
  bg: "#141414",
  "bg-2": "#1b1d1c",
  surface: "#222423",
  "surface-sunken": "#2b2e2c",
  border: "#383c3a",
  "border-strong": "#4a4e4c",
  "ui-3": "#6c726f",
  ink: "#f2f4f3",
  muted: "#a7aca9",
  faint: "#9aa09c",
  accent: "#f2f4f3",
  "accent-deep": "#ff5ca2",
  "accent-tint": "#4a1a30",
  "on-accent": "#141414",
  due: "#ff2e88",
  "due-hover": "#ff5ca2",
  "on-due": "#141414",
  again: "#ff5ca2",
  "again-deep": "#ff85b9",
  hard: "#ffe100",
  "hard-deep": "#fff09a",
  good: "#7ab0ff",
  "good-deep": "#a5caff",
  easy: "#c9ccca",
  "easy-deep": "#f2f4f3",
  new: "#8ab9ff",
  "new-mark": "#0a6cff",
  "new-bg": "#16294a",
  learning: "#f2f4f3",
  "learning-mark": "#f2f4f3",
  "learning-bg": "#4a4e4c",
  review: "#ffe100",
  "review-mark": "#ffe100",
  "review-bg": "#3b3500",
  relearning: "#ff8fc0",
  "relearning-mark": "#ff2e88",
  "relearning-bg": "#4a1a30",
  "shadow-overlay": "0 0 0 1px #6c726f",
  ...ARMIN_RATING_TOKENS,
};

const FLEXOKI_THEMES: ThemeDefinition[] = [
  {
    id: "flexoki-paper",
    name: "Flexoki Light",
    seeds: {
      background: "#fffcf0",
      text: "#100f0f",
      accent: "#1c6c66",
      again: "#af3029",
      hard: "#bc5215",
      good: "#66800b",
      easy: "#205ea6",
    },
  },
  {
    id: "flexoki-ink",
    name: "Flexoki Dark",
    seeds: {
      background: "#100f0f",
      text: "#cecdc3",
      accent: "#3aa99f",
      again: "#d14d41",
      hard: "#da702c",
      good: "#879a39",
      easy: "#4385be",
    },
  },
];

const VSCODE_THEMES: ThemeDefinition[] = [
  {
    id: "vscode-light-modern",
    name: "Light Modern",
    seeds: {
      background: "#ffffff",
      text: "#3b3b3b",
      accent: "#005fb8",
      again: "#cd3131",
      hard: "#bf8803",
      good: "#00bc00",
      easy: "#0451a5",
    },
  },
  {
    id: "vscode-dark-modern",
    name: "Dark Modern",
    seeds: {
      background: "#1f1f1f",
      text: "#cccccc",
      accent: "#0078d4",
      again: "#f14c4c",
      hard: "#cca700",
      good: "#23d18b",
      easy: "#3b8eea",
    },
  },
  {
    id: "vscode-light-plus",
    name: "Light+",
    seeds: {
      background: "#ffffff",
      text: "#000000",
      accent: "#007acc",
      again: "#cd3131",
      hard: "#bf8803",
      good: "#008000",
      easy: "#0451a5",
    },
  },
  {
    id: "vscode-dark-plus",
    name: "Dark+",
    seeds: {
      background: "#1e1e1e",
      text: "#d4d4d4",
      accent: "#007acc",
      again: "#f44747",
      hard: "#cca700",
      good: "#89d185",
      easy: "#569cd6",
    },
  },
  {
    id: "vscode-light-high-contrast",
    name: "Light High Contrast",
    highContrast: true,
    seeds: {
      background: "#ffffff",
      text: "#292929",
      accent: "#0f4a85",
      again: "#b5200d",
      hard: "#895503",
      good: "#388a34",
      easy: "#0f4a85",
    },
  },
  {
    id: "vscode-dark-high-contrast",
    name: "Dark High Contrast",
    highContrast: true,
    seeds: {
      background: "#000000",
      text: "#ffffff",
      accent: "#f38518",
      again: "#f48771",
      hard: "#ffd700",
      good: "#89d185",
      easy: "#3794ff",
    },
  },
  {
    id: "vscode-quiet-light",
    name: "Quiet Light",
    seeds: {
      background: "#f5f5f5",
      text: "#333333",
      accent: "#705697",
      again: "#aa3731",
      hard: "#ab6526",
      good: "#448c27",
      easy: "#4b69c6",
    },
  },
  {
    id: "vscode-solarized-light",
    name: "Solarized Light",
    seeds: {
      background: "#fdf6e3",
      text: "#586e75",
      accent: "#2aa198",
      again: "#dc322f",
      hard: "#cb4b16",
      good: "#859900",
      easy: "#268bd2",
    },
  },
  {
    id: "vscode-solarized-dark",
    name: "Solarized Dark",
    seeds: {
      background: "#002b36",
      text: "#93a1a1",
      accent: "#2aa198",
      again: "#dc322f",
      hard: "#cb4b16",
      good: "#859900",
      easy: "#268bd2",
    },
  },
  {
    id: "vscode-monokai",
    name: "Monokai",
    seeds: {
      background: "#272822",
      text: "#f8f8f2",
      accent: "#e6db74",
      again: "#f92672",
      hard: "#fd971f",
      good: "#a6e22e",
      easy: "#66d9ef",
    },
  },
  {
    id: "vscode-monokai-dimmed",
    name: "Monokai Dimmed",
    seeds: {
      background: "#1e1e1e",
      text: "#c5c8c6",
      accent: "#9872a2",
      again: "#c4625b",
      hard: "#ce6700",
      good: "#9aa83a",
      easy: "#6089b4",
    },
  },
  {
    id: "vscode-abyss",
    name: "Abyss",
    seeds: {
      background: "#000c18",
      text: "#6688cc",
      accent: "#ddbb88",
      again: "#f05050",
      hard: "#f28b54",
      good: "#22aa44",
      easy: "#6688cc",
    },
  },
  {
    id: "vscode-kimbie-dark",
    name: "Kimbie Dark",
    seeds: {
      background: "#221a0f",
      text: "#d3af86",
      accent: "#f79a32",
      again: "#dc3958",
      hard: "#f06431",
      good: "#889b4a",
      easy: "#8ab1b0",
    },
  },
  {
    id: "vscode-tomorrow-night-blue",
    name: "Tomorrow Night Blue",
    seeds: {
      background: "#002451",
      text: "#ffffff",
      accent: "#99ffff",
      again: "#ff9da4",
      hard: "#ffc58f",
      good: "#d1f1a9",
      easy: "#bbdaff",
    },
  },
  {
    id: "vscode-red",
    name: "Red",
    seeds: {
      background: "#390000",
      text: "#f8f8f8",
      accent: "#fec758",
      again: "#ff6666",
      hard: "#ff9a4d",
      good: "#b6d36a",
      easy: "#8ab0ff",
    },
  },
];

export const BUILT_IN_THEMES: readonly ThemeDefinition[] = [
  ...ARMIN_THEMES,
  ...FLEXOKI_THEMES,
  ...VSCODE_THEMES,
];

export function currentAppearance(appearance: Appearance): Appearance {
  return {
    ...appearance,
    lightTheme: RETIRED_THEME_IDS[appearance.lightTheme] ?? appearance.lightTheme,
    darkTheme: RETIRED_THEME_IDS[appearance.darkTheme] ?? appearance.darkTheme,
  };
}

const HEX_COLOR = /^#[0-9a-f]{6}$/;

export function isHexColor(value: string) {
  return HEX_COLOR.test(value);
}

type Rgb = [number, number, number];

function toRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: Rgb) {
  return `#${[r, g, b]
    .map((c) =>
      Math.round(Math.min(255, Math.max(0, c)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

export function mixColors(from: string, to: string, amount: number) {
  const a = toRgb(from);
  const b = toRgb(to);
  return toHex([0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * amount) as Rgb);
}

function luminance(hex: string) {
  const [r, g, b] = toRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function themeScheme(seeds: Pick<ThemeSeeds, "background">): ThemeScheme {
  return contrastRatio(seeds.background, "#ffffff") > contrastRatio(seeds.background, "#000000")
    ? "dark"
    : "light";
}

function readableOn(color: string, surfaces: string[], target: number, scheme: ThemeScheme) {
  const toward = scheme === "light" ? "#000000" : "#ffffff";
  for (let step = 0; step <= 20; step++) {
    const candidate = mixColors(color, toward, step / 20);
    if (surfaces.every((surface) => contrastRatio(candidate, surface) >= target)) return candidate;
  }
  return toward;
}

const AA = 4.5;

export function deriveThemeTokens(theme: Pick<ThemeDefinition, "seeds" | "highContrast">) {
  const { seeds } = theme;
  const scheme = themeScheme(seeds);
  const bg = seeds.background;
  const ink = seeds.text;
  const hc = theme.highContrast === true;
  const toward = (amount: number) => mixColors(bg, ink, amount);
  const bg2 = toward(hc ? 0 : 0.04);
  const surfaces = [bg, bg2];

  const solid = (seed: string) => readableOn(seed, surfaces, AA, scheme);
  const accent = solid(seeds.accent);
  const again = solid(seeds.again);
  const hard = solid(seeds.hard);
  const good = solid(seeds.good);
  const easy = solid(seeds.easy);
  const hover = (color: string) => mixColors(color, ink, 0.14);
  const rating = (seed: string) => {
    const readable = solid(seed);
    if (readable !== seed && contrastRatio(ink, seed) >= AA) {
      return { fill: seed, hover: mixColors(seed, bg, 0.14), text: ink };
    }
    return { fill: readable, hover: hover(readable), text: bg };
  };
  const rateAgain = rating(seeds.again);
  const rateHard = rating(seeds.hard);
  const rateGood = rating(seeds.good);
  const rateEasy = rating(seeds.easy);
  const deep = (color: string) => mixColors(color, scheme === "light" ? ink : bg, 0.2);

  const state = (seed: string) => {
    const tint = mixColors(bg, seed, scheme === "light" ? 0.12 : 0.16);
    return [readableOn(seed, [tint, bg], AA, scheme), tint] as const;
  };
  const [newColor, newBg] = state(seeds.easy);
  const [learning, learningBg] = state(seeds.accent);
  const [review, reviewBg] = state(seeds.good);
  const [relearning, relearningBg] = state(seeds.hard);

  const border = hc ? ink : toward(0.1);
  const borderStrong = hc ? ink : toward(0.15);

  const tokens: ThemeTokens = {
    bg,
    "bg-2": bg2,
    surface: bg,
    "surface-sunken": toward(hc ? 0.08 : 0.04),
    border,
    "border-strong": borderStrong,
    "ui-3": toward(0.2),
    ink,
    muted: hc ? ink : readableOn(mixColors(ink, bg, 0.25), surfaces, AA, scheme),
    faint: hc ? ink : readableOn(mixColors(ink, bg, 0.35), surfaces, AA, scheme),
    accent,
    "accent-deep": hover(accent),
    "accent-tint": mixColors(bg, accent, 0.14),
    "on-accent": bg,
    due: accent,
    "due-hover": hover(accent),
    "on-due": bg,
    again,
    "again-deep": deep(again),
    hard,
    "hard-deep": deep(hard),
    good,
    "good-deep": deep(good),
    easy,
    "easy-deep": deep(easy),
    "rate-again": rateAgain.fill,
    "rate-again-hover": rateAgain.hover,
    "on-rate-again": rateAgain.text,
    "rate-hard": rateHard.fill,
    "rate-hard-hover": rateHard.hover,
    "on-rate-hard": rateHard.text,
    "rate-good": rateGood.fill,
    "rate-good-hover": rateGood.hover,
    "on-rate-good": rateGood.text,
    "rate-easy": rateEasy.fill,
    "rate-easy-hover": rateEasy.hover,
    "on-rate-easy": rateEasy.text,
    new: newColor,
    "new-mark": newColor,
    "new-bg": newBg,
    learning,
    "learning-mark": learning,
    "learning-bg": learningBg,
    review,
    "review-mark": review,
    "review-bg": reviewBg,
    relearning,
    "relearning-mark": relearning,
    "relearning-bg": relearningBg,
    "shadow-overlay": `0 0 0 1px ${scheme === "light" || hc ? ink : toward(0.4)}`,
  };
  return tokens;
}

export function findTheme(appearance: Appearance, id: string): ThemeDefinition | undefined {
  return (
    BUILT_IN_THEMES.find((t) => t.id === id) ?? appearance.customThemes.find((t) => t.id === id)
  );
}

export type ResolvedTheme = { id: string; scheme: ThemeScheme; tokens: ThemeTokens | null };

export function resolveSlot(appearance: Appearance, slot: ThemeScheme): ResolvedTheme {
  const { lightTheme, darkTheme } = currentAppearance(appearance);
  const theme = findTheme(appearance, slot === "light" ? lightTheme : darkTheme);
  const fallback = slot === "light" ? ARMIN_LIGHT_ID : ARMIN_DARK_ID;
  const id = theme?.id ?? fallback;
  if (!theme || ARMIN_THEMES.includes(theme)) {
    return { id, scheme: id === ARMIN_DARK_ID ? "dark" : "light", tokens: null };
  }
  return { id: theme.id, scheme: themeScheme(theme.seeds), tokens: deriveThemeTokens(theme) };
}

export function resolvedTokens({ scheme, tokens }: ResolvedTheme): ThemeTokens {
  return tokens ?? (scheme === "dark" ? ARMIN_DARK_TOKENS : ARMIN_LIGHT_TOKENS);
}

const CUSTOM_ID = /^custom-[a-z0-9-]{1,40}$/;

export function isCustomThemeId(id: string) {
  return CUSTOM_ID.test(id);
}

export function appearanceProblem(appearance: Appearance): string | null {
  if (!["light", "dark", "system"].includes(appearance.mode)) return "Unknown theme mode.";
  if (appearance.customThemes.length > MAX_CUSTOM_THEMES) {
    return `You can keep up to ${MAX_CUSTOM_THEMES} custom themes.`;
  }
  const ids = new Set<string>();
  for (const theme of appearance.customThemes) {
    if (!isCustomThemeId(theme.id) || ids.has(theme.id)) return "Invalid custom theme id.";
    ids.add(theme.id);
    const name = theme.name.trim();
    if (!name || name.length > MAX_THEME_NAME_LENGTH) {
      return `Theme names need 1 to ${MAX_THEME_NAME_LENGTH} characters.`;
    }
    const keys = Object.keys(theme.seeds);
    if (
      keys.length !== THEME_SEED_KEYS.length ||
      !THEME_SEED_KEYS.every((key) => isHexColor(theme.seeds[key]))
    ) {
      return "Theme colors must be six-digit hex colors like #1a2b3c.";
    }
  }
  const { lightTheme, darkTheme } = currentAppearance(appearance);
  for (const id of [lightTheme, darkTheme]) {
    if (!BUILT_IN_THEMES.some((t) => t.id === id) && !ids.has(id)) return "Unknown theme.";
  }
  return null;
}
