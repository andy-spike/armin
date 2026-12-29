import { useEffect, useMemo } from "react";
import { style } from "one";
import { useQuery } from "convex/react";
import { api } from "@armin/backend/api";
import type { StatsOverview } from "@armin/backend/types";
import { ButtonLink } from "../../components/Button";
import { SettingsIcon } from "../../components/Icons";
import { EmptyState, LoadingState } from "../../components/States";
import { useSessionUserId } from "../../lib/auth-client";
import { plural } from "../../lib/format";
import { readCached, writeCached } from "../../lib/local-cache";
import { tokens, uiStyles } from "../../lib/theme";
import { useStudyClock } from "../../lib/use-study-clock";

export { ScreenError as ErrorBoundary } from "../../components/ScreenError";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const PLOT_HEIGHT = 112;
const HEATMAP_WEEKS = 16;

const summary = style({
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  marginTop: 12,
  marginInline: 0,
  marginBottom: 0,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: tokens.border,
  backgroundColor: tokens.surface,
});

const summaryItem = style({
  padding: 16,
});

const summaryDivider = style({
  borderInlineStartWidth: 1,
  borderInlineStartStyle: "solid",
  borderInlineStartColor: tokens.border,
});

const summaryValue = style({
  margin: 0,
  marginTop: 6,
  marginBottom: 6,
  fontFamily: tokens.fontDisplay,
  fontSize: 44,
  fontWeight: 800,
  lineHeight: "44px",
  color: tokens.ink,
});

const section = style({
  display: "flex",
  flexDirection: "column",
  marginTop: 16,
  padding: 16,
  borderWidth: 1,
  borderStyle: "solid",
  borderColor: tokens.border,
  backgroundColor: tokens.surface,
});

const stackedBar = style({
  display: "flex",
  gap: 1,
  height: 10,
  marginTop: 14,
  marginBottom: 6,
  backgroundColor: tokens.border,
  overflow: "hidden",
});

const swatch = style({
  flexShrink: 0,
  width: 10,
  height: 10,
});

const stateRow = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 16,
  minHeight: 44,
  borderTopWidth: 1,
  borderTopStyle: "solid",
  borderTopColor: tokens.border,
});

const stateRowFirst = style({ borderTopWidth: 0 });

const stateValue = style({
  minWidth: 56,
  fontFamily: tokens.fontDisplay,
  fontSize: 24,
  fontWeight: 800,
  lineHeight: "28px",
  textAlign: "right",
  fontVariantNumeric: "tabular-nums",
});

const plot = style({
  display: "grid",
  gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
  alignItems: "end",
  marginTop: 20,
  borderBottomWidth: 1,
  borderBottomStyle: "solid",
  borderBottomColor: tokens.borderStrong,
});

const plotColumn = style({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "flex-end",
  gap: 4,
  height: PLOT_HEIGHT + 24,
});

const bar = style({
  width: 24,
});

const axis = style({
  display: "grid",
  gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
  marginTop: 6,
  textAlign: "center",
});

const heatmapGrid = style({
  display: "flex",
  gap: 3,
  marginTop: 14,
  overflowX: "auto",
  paddingBottom: 4,
});

const heatmapColumn = style({
  display: "flex",
  flexDirection: "column",
  gap: 3,
  flex: 1,
  minWidth: 12,
});

const heatmapCell = style({
  width: "100%",
  aspectRatio: "1",
});

const HEAT_LEVELS = [
  `color-mix(in srgb, ${tokens.border} 65%, ${tokens.surface})`,
  `color-mix(in srgb, ${tokens.accent} 28%, ${tokens.surface})`,
  `color-mix(in srgb, ${tokens.accent} 52%, ${tokens.surface})`,
  `color-mix(in srgb, ${tokens.accent} 76%, ${tokens.surface})`,
  tokens.accent,
];

function heatColor(count: number, peak: number) {
  if (count <= 0) return HEAT_LEVELS[0];
  return HEAT_LEVELS[Math.max(1, Math.min(4, Math.ceil((count / peak) * 4)))];
}

function ActivityHeatmap({
  days,
  totalReviews,
}: {
  days: { key: string; count: number }[];
  totalReviews: number;
}) {
  const columns = useMemo(() => {
    const out: { key: string; count: number }[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      out.push(days.slice(i, i + 7));
    }
    return out;
  }, [days]);
  const peak = Math.max(1, ...days.map((day) => day.count));

  return (
    <section {...section}>
      <h2 {...uiStyles.sectionHeading}>Recent activity</h2>
      <p {...uiStyles.mutedText} style={{ marginTop: 4 }}>
        {totalReviews > 0
          ? `${plural(totalReviews, "review")} in the last ${HEATMAP_WEEKS} weeks.`
          : "Your daily study history will fill in here."}
      </p>
      <div {...heatmapGrid} aria-label="Study activity heatmap">
        {columns.map((week, weekIndex) => (
          <div key={week[0]?.key ?? weekIndex} {...heatmapColumn}>
            {week.map((day) => (
              <span
                key={day.key}
                {...heatmapCell}
                style={{ backgroundColor: heatColor(day.count, peak) }}
              />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

function CardStates({ states }: { states: StatsOverview["states"] }) {
  const rows = [
    { label: "New", count: states.newCount, color: tokens.newMark },
    { label: "Learning", count: states.learningCount, color: tokens.learningMark },
    { label: "Review", count: states.reviewCount, color: tokens.reviewMark },
    { label: "Relearning", count: states.relearningCount, color: tokens.relearningMark },
    { label: "Locked", count: states.lockedCount, color: tokens.ui3 },
  ];
  const total = rows.reduce((sum, row) => sum + row.count, 0);

  return (
    <section {...section}>
      <h2 {...uiStyles.sectionHeading}>Card states</h2>
      {total > 0 ? (
        <div aria-hidden="true" {...stackedBar}>
          {rows
            .filter((row) => row.count > 0)
            .map((row) => (
              <span
                key={row.label}
                style={{
                  flexGrow: row.count,
                  flexBasis: 0,
                  minWidth: 4,
                  backgroundColor: row.color,
                }}
              />
            ))}
        </div>
      ) : null}
      <div>
        {rows.map((row, index) => (
          <div key={row.label} {...style(stateRow, index === 0 && stateRowFirst)}>
            <span style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 15 }}>
              <span aria-hidden="true" {...swatch} style={{ backgroundColor: row.color }} />
              {row.label}
            </span>
            <span style={{ display: "flex", alignItems: "baseline" }}>
              {total > 0 ? (
                <span {...uiStyles.metaText}>{Math.round((row.count / total) * 100)}%</span>
              ) : null}
              <span {...stateValue}>{row.count}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Forecast({ days }: { days: StatsOverview["forecast"]["days"] }) {
  const max = Math.max(1, ...days.map((day) => day.count));
  const total = days.reduce((sum, day) => sum + day.count, 0);

  return (
    <section {...section}>
      <h2 {...uiStyles.sectionHeading}>Next 7 days</h2>
      <p {...uiStyles.mutedText} style={{ marginTop: 4 }}>
        {total > 0
          ? `${plural(total, "review")} scheduled. New cards are extra.`
          : "No reviews scheduled yet. They appear here after you study new cards."}
      </p>
      {total > 0 ? (
        <>
          <div {...plot}>
            {days.map((day, index) => (
              <div
                key={day.key}
                role="img"
                aria-label={`${index === 0 ? "Today" : WEEKDAYS[day.weekday]}: ${plural(day.count, "review")}`}
                {...plotColumn}
              >
                <span {...uiStyles.metaText}>{day.count}</span>
                {day.count > 0 ? (
                  <span
                    {...bar}
                    style={{
                      height: Math.max(4, Math.round((day.count / max) * PLOT_HEIGHT)),
                      backgroundColor: index === 0 ? tokens.accent : tokens.ui3,
                    }}
                  />
                ) : null}
              </div>
            ))}
          </div>
          <div aria-hidden="true" {...axis}>
            {days.map((day, index) => (
              <span
                key={day.key}
                {...uiStyles.metaText}
                style={index === 0 ? { color: tokens.ink, fontWeight: 700 } : undefined}
              >
                {index === 0 ? "Today" : WEEKDAYS[day.weekday]}
              </span>
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}

export default function StatsTabScreen() {
  const userId = useSessionUserId() ?? "";
  const [now] = useStudyClock();
  const liveOverview = useQuery(api.stats.overview, { now });
  const heatmap = useQuery(api.stats.heatmap, { weeks: HEATMAP_WEEKS, now });
  const cachedOverview = readCached<StatsOverview | null>(userId, "stats_overview");

  useEffect(() => {
    if (userId && liveOverview !== undefined) {
      writeCached(userId, "stats_overview", liveOverview);
    }
  }, [userId, liveOverview]);

  const overview = liveOverview !== undefined ? liveOverview : (cachedOverview ?? undefined);

  return (
    <main {...uiStyles.tabScreen}>
      <section {...uiStyles.content}>
        <header {...uiStyles.pageHeader}>
          <h1 {...uiStyles.displayHeading}>Stats</h1>
          <ButtonLink href="/settings" variant="ghost">
            <SettingsIcon size={18} aria-hidden="true" />
            Settings
          </ButtonLink>
        </header>

        {overview === undefined ? (
          <LoadingState label="Adding up your reviews…" />
        ) : overview === null ? (
          <EmptyState title="Stats are unavailable">
            Your library isn’t ready yet. Try again in a moment.
          </EmptyState>
        ) : (
          <>
            <dl {...summary}>
              <div {...summaryItem}>
                <dt {...uiStyles.labelText}>Current streak</dt>
                <dd {...summaryValue}>{plural(overview.streak.current, "day")}</dd>
                <dd {...uiStyles.metaText}>Longest {plural(overview.streak.longest, "day")}</dd>
              </div>
              <div {...style(summaryItem, summaryDivider)}>
                <dt {...uiStyles.labelText}>30-day retention</dt>
                <dd {...summaryValue}>
                  {overview.retention.ratio === null
                    ? "—"
                    : `${Math.round(overview.retention.ratio * 100)}%`}
                </dd>
                <dd {...uiStyles.metaText}>
                  {overview.retention.reviews > 0
                    ? `From ${plural(overview.retention.reviews, "review")}`
                    : "Not enough reviews yet"}
                </dd>
              </div>
            </dl>
            {heatmap ? <ActivityHeatmap days={heatmap.days} totalReviews={heatmap.total} /> : null}
            <CardStates states={overview.states} />
            <Forecast days={overview.forecast.days.slice(0, 7)} />
          </>
        )}
      </section>
    </main>
  );
}
