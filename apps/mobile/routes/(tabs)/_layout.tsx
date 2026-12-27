import { startTransition, useEffect, useState } from "react";
import { Link, Tabs, style, useScreen, useSystemScheme } from "one";
import { AuthGate } from "../../components/AuthGate";
import {
  BrowseTabIcon,
  DecksTabIcon,
  ReviewTabIcon,
  StatsTabIcon,
} from "../../components/NavIcons";
import { tabIcons } from "../../components/tabIcons";
import { runInSteps } from "../../lib/idle";
import { prewarmTabs } from "../../lib/prewarm";
import { tabBarColors, tokens } from "../../lib/theme";

const TABS = [
  { name: "index", title: "Review" },
  { name: "decks", title: "Decks" },
  { name: "browse", title: "Browse" },
  { name: "stats", title: "Stats" },
] as const;

const WEB_ICONS: Record<string, typeof ReviewTabIcon> = {
  index: ReviewTabIcon,
  decks: DecksTabIcon,
  browse: BrowseTabIcon,
  stats: StatsTabIcon,
};

const tabBar = style({
  position: "fixed",
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: 10,
  backgroundColor: tokens.paper,
  borderTopWidth: 1,
  borderTopStyle: "solid",
  borderTopColor: tokens.ui2,
  paddingBottom: "env(safe-area-inset-bottom, 0px)",
});

const tabRow = style({
  display: "grid",
  gridTemplateColumns: "repeat(4, 1fr)",
  maxWidth: 640,
  marginInline: "auto",
});

const tabItem = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: 3,
  height: 56,
  fontSize: 12,
  fontWeight: 500,
  lineHeight: "16px",
});

function WebTabBar() {
  const { screens, focused } = useScreen();

  return (
    <div className="armin-tab-stage">
      {focused?.element}
      <nav aria-label="Primary" {...tabBar}>
        <div {...tabRow}>
          {screens.map((tab) => {
            const Icon = WEB_ICONS[tab.name] ?? ReviewTabIcon;
            return (
              <Link
                key={tab.name}
                href={tab.href}
                aria-current={tab.isFocused ? "page" : undefined}
                {...tabItem}
                style={{ color: tab.isFocused ? tokens.ink : tokens.muted }}
              >
                <Icon
                  color={tab.isFocused ? tokens.accent : tokens.muted}
                  size={22}
                  focused={tab.isFocused}
                />
                <span>{tab.options.title ?? tab.name}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

const WARM_DELAY_MS = 500;
const WARM_TABS = ["decks", "browse", "stats"] as const;

function TabsNavigator() {
  const colors = tabBarColors[useSystemScheme()];
  const [warmCount, setWarmCount] = useState(0);

  useEffect(() => {
    if (process.env.ONE_PLATFORM === "web") return;
    return runInSteps(
      [
        prewarmTabs,
        ...WARM_TABS.map((_, index) => () => startTransition(() => setWarmCount(index + 1))),
      ],
      WARM_DELAY_MS,
    );
  }, []);

  const warmTabs: readonly string[] = WARM_TABS.slice(0, warmCount);

  return (
    <Tabs
      screenOptions={{
        lazy: true,
        inactive: "keep",
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        ...(process.env.ONE_PLATFORM === "android"
          ? { tabBarStyle: { backgroundColor: colors.paper } }
          : {}),
      }}
    >
      {TABS.map(({ name, title }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{ title, tabBarIcon: tabIcons[name], lazy: !warmTabs.includes(name) }}
        />
      ))}
      <WebTabBar />
    </Tabs>
  );
}

export default function TabsLayout() {
  return (
    <AuthGate>
      <TabsNavigator />
    </AuthGate>
  );
}
