import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { cn, plural } from "@/lib/utils";

type HeatmapDay = {
  key: string;
  count: number;
  weekday: number;
};

const LEVEL_FILLS = [
  "color-mix(in srgb, var(--color-border) 65%, var(--color-surface))",
  "color-mix(in srgb, var(--color-accent) 28%, var(--color-surface))",
  "color-mix(in srgb, var(--color-accent) 52%, var(--color-surface))",
  "color-mix(in srgb, var(--color-accent) 76%, var(--color-surface))",
  "var(--color-accent)",
];

const WEEKDAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];

const EDGE_ROOM = 4;

const MONTH_ROW = 16;

const CELL_RADIUS = 2;

const ARROW_STEPS: Record<string, number> = {
  ArrowUp: -1,
  ArrowDown: 1,
  ArrowLeft: -7,
  ArrowRight: 7,
};

const SIZES = {
  compact: { maxCell: 13, minCell: 10, gap: 2 },
  full: { maxCell: 18, minCell: 11, gap: 3 },
} as const;

const DAY_FORMAT = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const DAY_WEEKDAY_FORMAT = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const MONTH_FORMAT = new Intl.DateTimeFormat(undefined, { month: "short", timeZone: "UTC" });

function dateFromKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatStudyDay(key: string) {
  return DAY_FORMAT.format(dateFromKey(key));
}

function levelFor(count: number, peak: number) {
  if (count <= 0) return 0;
  return Math.max(1, Math.min(4, Math.ceil((count / peak) * 4)));
}

function cellPath(x: number, y: number, side: number) {
  const edge = side - 2 * CELL_RADIUS;
  const arc = (dx: number, dy: number) => `a${CELL_RADIUS} ${CELL_RADIUS} 0 0 1 ${dx} ${dy}`;
  return `M${x + CELL_RADIUS} ${y}h${edge}${arc(CELL_RADIUS, CELL_RADIUS)}v${edge}${arc(-CELL_RADIUS, CELL_RADIUS)}h${-edge}${arc(-CELL_RADIUS, -CELL_RADIUS)}v${-edge}${arc(CELL_RADIUS, -CELL_RADIUS)}z`;
}

function monthLabels(days: readonly HeatmapDay[], offset: number, weeks: number) {
  const labels: { week: number; text: string }[] = [];
  let lastMonth = "";
  days.forEach((day, index) => {
    const month = day.key.slice(0, 7);
    if (month === lastMonth) return;
    lastMonth = month;
    const week = Math.floor((offset + index) / 7);
    const column = day.weekday === 0 || index === 0 ? week : week + 1;
    labels.push({ week: column, text: MONTH_FORMAT.format(dateFromKey(day.key)) });
  });
  return labels.filter((label, index) => (labels[index + 1]?.week ?? weeks) - label.week >= 3);
}

export function ReviewHeatmap({
  days,
  size = "full",
  className,
}: {
  days: readonly HeatmapDay[];
  size?: "compact" | "full";
  className?: string;
}) {
  const { maxCell, minCell, gap } = SIZES[size];
  const offset = days[0]?.weekday ?? 0;
  const weeks = Math.max(1, Math.ceil((offset + days.length) / 7));
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const scroller = useRef<HTMLDivElement>(null);
  const label =
    total === 0
      ? `No reviews in the last ${days.length} days.`
      : `Review activity: ${plural(total, "review")} across ${days.length} days.`;

  const months = useMemo(() => monthLabels(days, offset, weeks), [days, offset, weeks]);

  const step = maxCell + gap;
  const levelPaths = useMemo(() => {
    const peak = Math.max(1, ...days.map((day) => day.count));
    const paths = LEVEL_FILLS.map(() => "");
    days.forEach((day, index) => {
      const x = Math.floor((offset + index) / 7) * step;
      paths[levelFor(day.count, peak)] += cellPath(x, day.weekday * step, maxCell);
    });
    return paths;
  }, [days, offset, step, maxCell]);

  const [active, setActive] = useState<number | null>(null);

  useLayoutEffect(() => {
    const node = scroller.current;
    if (node) node.scrollLeft = node.scrollWidth;
  }, [weeks]);

  const chartWidth = weeks * step - gap;
  const chartHeight = 7 * step - gap;
  const frameWidth = chartWidth + 32 + EDGE_ROOM;

  const cellAt = (index: number) => {
    const day = days[index];
    if (!day) return null;
    return { day, x: Math.floor((offset + index) / 7) * step, y: day.weekday * step };
  };
  const today = cellAt(days.length - 1);
  const shown = active === null ? null : cellAt(active);

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const scale = chartWidth / box.width;
    const week = Math.floor(((event.clientX - box.left) * scale + gap / 2) / step);
    const weekday = Math.floor(((event.clientY - box.top) * scale + gap / 2) / step);
    const index = week * 7 + weekday - offset;
    setActive(weekday >= 0 && weekday < 7 && index in days ? index : null);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") return setActive(null);
    const move = ARROW_STEPS[event.key];
    if (move === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const last = days.length - 1;
    setActive((current) => (current === null ? last : Math.min(last, Math.max(0, current + move))));
  };

  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <div className="flex min-w-0 gap-2" style={{ maxWidth: frameWidth }}>
        <div
          aria-hidden
          className="grid shrink-0 grid-rows-7 pb-1 text-[0.75rem] leading-none text-muted"
          style={{ paddingTop: MONTH_ROW, rowGap: gap }}
        >
          {WEEKDAY_LABELS.map((text, index) => (
            <span key={index} className="flex w-6 items-center">
              {text}
            </span>
          ))}
        </div>
        <div ref={scroller} className="min-w-0 flex-1 overflow-x-auto pb-1">
          <div
            style={{
              minWidth: weeks * minCell + (weeks - 1) * gap + EDGE_ROOM,
              paddingRight: EDGE_ROOM,
            }}
          >
            <div
              aria-hidden
              className="relative text-[0.75rem] leading-none text-muted"
              style={{ height: MONTH_ROW }}
            >
              {months.map((month) => (
                <span
                  key={`${month.week}-${month.text}`}
                  className="absolute top-0"
                  style={{ left: `${(month.week / weeks) * 100}%` }}
                >
                  {month.text}
                </span>
              ))}
            </div>
            <div className="relative">
              {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                role="img"
                aria-label={label}
                // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                tabIndex={0}
                className="block w-full overflow-visible"
                onPointerMove={onPointerMove}
                onPointerLeave={() => setActive(null)}
                onKeyDown={onKeyDown}
                onBlur={() => setActive(null)}
              >
                {levelPaths.map((path, level) => (
                  <path key={level} d={path} fill={LEVEL_FILLS[level]} />
                ))}
                {today && <CellOutline {...today} side={maxCell} />}
                {shown && <CellOutline {...shown} side={maxCell} />}
              </svg>
              {shown && (
                <div
                  role="status"
                  className="pointer-events-none absolute z-10 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-ink shadow-overlay"
                  style={{
                    left: `${((shown.x + maxCell / 2) / chartWidth) * 100}%`,
                    translate: `${-((shown.x + maxCell / 2) / chartWidth) * 100}%`,
                    ...(shown.day.weekday < 3
                      ? { top: `calc(${((shown.y + maxCell) / chartHeight) * 100}% + 6px)` }
                      : { bottom: `calc(${(1 - shown.y / chartHeight) * 100}% + 6px)` }),
                  }}
                >
                  {DAY_WEEKDAY_FORMAT.format(dateFromKey(shown.day.key))}:{" "}
                  {plural(shown.day.count, "review")}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div
        className="flex items-center justify-end gap-1 text-[0.75rem] leading-none text-muted"
        style={{ maxWidth: frameWidth }}
      >
        <span className="mr-0.5">Less</span>
        {LEVEL_FILLS.map((fill) => (
          <span
            key={fill}
            className="size-2.5 rounded-[2px]"
            style={{ background: fill }}
            aria-hidden
          />
        ))}
        <span className="ml-0.5">More</span>
      </div>
    </div>
  );
}

function CellOutline({ x, y, side }: { x: number; y: number; side: number }) {
  return (
    <rect
      x={x + 0.75}
      y={y + 0.75}
      width={side - 1.5}
      height={side - 1.5}
      rx={CELL_RADIUS}
      fill="none"
      stroke="var(--color-ink)"
      strokeWidth={1.5}
    />
  );
}
