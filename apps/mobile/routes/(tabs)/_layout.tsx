import { startTransition, useEffect, useState } from "react";
import { Link, Tabs, style, useScreen } from "one";
import { AuthGate } from "../../components/AuthGate";
import { tabIcons } from "../../components/tabIcons";
import { useThemeTokens } from "../../lib/appearance";
import { hapticSelect } from "../../lib/haptics";
import { runInSteps } from "../../lib/idle";
import { prewarmTabs } from "../../lib/prewarm";
import { tokens } from "../../lib/theme";

const TABS = [
  { name: "index", title: "Review" },
  { name: "decks", title: "Decks" },
  { name: "browse", title: "Browse" },
  { name: "stats", title: "Stats" },
] as const;

const tabBar = style({
  backgroundColor: tokens.surface,
  borderTopWidth: 1,
  borderTopStyle: "solid",
  borderTopColor: tokens.border,
  paddingBottom: "env(safe-area-inset-bottom, 0px)",
});

const webTabBar = style({ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 10 });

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
  padding: 0,
  borderWidth: 0,
  borderTopWidth: 3,
  borderStyle: "solid",
  borderColor: "transparent",
  borderRadius: 0,
  backgroundColor: "transparent",
  color: tokens.muted,
  fontSize: 13,
  fontWeight: 500,
  lineHeight: "16px",
});

const tabItemFocused = style({
  borderTopColor: tokens.accent,
  color: tokens.ink,
  fontWeight: 700,
});

function TabFace({ name, title, focused }: { name: string; title: string; focused: boolean }) {
  const Icon = tabIcons[name as keyof typeof tabIcons] ?? tabIcons.index;
  return (
    <>
      <Icon color={focused ? tokens.ink : tokens.muted} size={22} focused={focused} />
      <span>{title}</span>
    </>
  );
}

function WebTabBar() {
  const { screens, focused } = useScreen();

  return (
    <div className="armin-tab-stage">
      {focused?.element}
      <nav aria-label="Primary" {...style(tabBar, webTabBar)}>
        <div {...tabRow}>
          {screens.map((tab) => (
            <Link
              key={tab.name}
              href={tab.href}
              aria-current={tab.isFocused ? "page" : undefined}
              {...style(tabItem, tab.isFocused && tabItemFocused)}
            >
              <TabFace
                name={tab.name}
                title={tab.options.title ?? tab.name}
                focused={tab.isFocused}
              />
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}

function AndroidTabBar({
  selectedTab,
  selectTab,
}: {
  selectedTab: string;
  selectTab: (name: string) => void;
}) {
  return (
    <nav aria-label="Primary" {...tabBar}>
      <div {...tabRow}>
        {TABS.map(({ name, title }) => (
          <button
            key={name}
            type="button"
            aria-current={selectedTab === name ? "page" : undefined}
            {...style(tabItem, selectedTab === name && tabItemFocused)}
            onClick={() => {
              hapticSelect();
              selectTab(name);
            }}
          >
            <TabFace name={name} title={title} focused={selectedTab === name} />
          </button>
        ))}
      </div>
    </nav>
  );
}

const WARM_DELAY_MS = 500;
const WARM_TABS = ["decks", "browse", "stats"] as const;

function TabsNavigator() {
  const colors = useThemeTokens();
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
      {...(process.env.ONE_PLATFORM === "android"
        ? { tabBar: (props) => <AndroidTabBar {...props} /> }
        : {})}
      screenOptions={{
        lazy: true,
        inactive: "keep",
        sceneStyle: { backgroundColor: colors.bg },
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.muted,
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
