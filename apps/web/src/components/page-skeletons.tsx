import { CARD_NODE_HEIGHT } from "@/features/graph/graph-dimensions";
import type { ReactNode } from "react";
import { SessionTitle } from "@/features/review/parts";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function Line({ box, className }: { box: string; className: string }) {
  return (
    <div className={cn("flex items-center", box)}>
      <Skeleton className={className} />
    </div>
  );
}

function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="page-title">{children}</h1>;
}

function FieldSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Line box="h-3.5" className="h-3 w-12" />
      <Skeleton className="h-9 w-full" />
    </div>
  );
}

function BrowseFilterBarSkeleton() {
  return (
    <div className="@container mb-4 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-9 w-full sm:w-auto sm:min-w-56 sm:flex-1" />
        <Skeleton className="h-9 w-full sm:w-44" />
      </div>
      <div className="grid grid-cols-2 gap-2 @lg:grid-cols-4 @3xl:flex @3xl:flex-wrap @3xl:items-center">
        <Skeleton className="h-9 w-full @3xl:w-36" />
        <Skeleton className="h-9 w-full @3xl:w-40" />
        <Skeleton className="h-9 w-full @3xl:w-48" />
        <Skeleton className="h-9 w-full @3xl:w-40" />
      </div>
    </div>
  );
}

function DeckTileSkeleton() {
  return (
    <li className="flex h-[11.75rem] flex-col border border-border bg-surface p-5">
      <Line box="h-7" className="h-5 w-2/3" />
      <Line box="mt-1 h-5" className="h-3.5 w-full" />
      <div className="mt-auto flex h-4 items-center justify-between">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-16" />
      </div>
      <Skeleton className="mt-1.5 h-1.5 w-full" />
      <div className="mt-2.5 flex h-4 items-center gap-3">
        <Skeleton className="h-3 w-12" />
        <Skeleton className="h-3 w-12" />
      </div>
    </li>
  );
}

export function DeckGridSkeleton() {
  return (
    <>
      <div className="mb-4 flex justify-end">
        <Skeleton className="h-9 w-[198px]" />
      </div>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <DeckTileSkeleton key={i} />
        ))}
      </ul>
    </>
  );
}

export function StudyActivitySkeleton() {
  return (
    <div className="flex flex-col gap-6 md:flex-row" role="status" aria-busy>
      <span className="sr-only">Loading study activity</span>
      <div className="grid grid-cols-3 gap-4 md:w-40 md:grid-cols-1">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </div>
      <Skeleton className="h-[130px] w-full md:h-auto md:flex-1" />
    </div>
  );
}

function DecksPageSkeleton() {
  return (
    <div>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <PageTitle>Decks</PageTitle>
          <Line box="mt-1.5 h-5" className="h-3.5 w-56" />
        </div>
        <Skeleton className="h-9 w-[123px]" />
      </header>
      <div className="mb-6 border border-border bg-surface">
        <Line box="h-[2.6875rem] border-b border-border px-4" className="h-3.5 w-40" />
        <div className="px-4 py-3">
          <StudyActivitySkeleton />
        </div>
      </div>
      <DeckGridSkeleton />
    </div>
  );
}

function FlashcardTileSkeleton({ showDeck = false }: { showDeck?: boolean }) {
  const badges = (
    <div className="flex items-center gap-1.5">
      <Skeleton className="h-5 w-14" />
      <Skeleton className="h-5 w-20" />
    </div>
  );
  return (
    <li className="flex min-h-[15rem] flex-col border border-border bg-surface p-4">
      <div className="flex h-8 items-center justify-between gap-2">
        {showDeck ? <Skeleton className="h-3 w-32" /> : badges}
        <Skeleton className="h-4 w-5 shrink-0" />
      </div>
      {showDeck && <div className="mt-2 flex h-[21px] items-center">{badges}</div>}
      <div className="mt-3 flex flex-1 flex-col">
        <div className="flex flex-col gap-1">
          <Line box="h-5" className="h-3.5 w-full" />
          <Line box="h-5" className="h-3.5 w-3/5" />
          <Line box="h-[21px]" className="h-3 w-4/5" />
        </div>
        <div className="mt-auto flex pt-3">
          <Skeleton className="h-[21px] w-11" />
        </div>
      </div>
    </li>
  );
}

export function FlashcardGridSkeleton({ showDeck = false }: { showDeck?: boolean }) {
  return (
    <>
      <Line box="mb-3 h-4" className="h-3 w-28" />
      <ul className="card-grid grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <FlashcardTileSkeleton key={i} showDeck={showDeck} />
        ))}
      </ul>
    </>
  );
}

export function BrowseContentSkeleton() {
  return (
    <>
      <BrowseFilterBarSkeleton />
      <FlashcardGridSkeleton showDeck />
    </>
  );
}

function BrowsePageSkeleton() {
  return (
    <div>
      <header className="mb-6">
        <PageTitle>Browse</PageTitle>
        <p className="mt-1.5 text-sm text-muted">
          Every flashcard across your decks. Search, filter, and sort to find anything.
        </p>
      </header>
      <BrowseContentSkeleton />
    </div>
  );
}

export function DeckHeaderSkeleton() {
  return (
    <header className="mb-6 mt-4 flex flex-wrap items-end justify-between gap-4">
      <div className="w-72 max-w-full">
        <Line box="h-[42px]" className="h-8 w-full" />
        <Line box="mt-1 h-5" className="h-3.5 w-48" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-9 w-[113px]" />
        <Skeleton className="h-9 w-[114px]" />
        <Skeleton className="h-9 w-[98px]" />
        <Skeleton className="h-9 w-[93px]" />
      </div>
    </header>
  );
}

export function DeckCardsSkeleton({ withFilters = true }: { withFilters?: boolean }) {
  return (
    <>
      {withFilters && (
        <div className="mb-5 border border-border bg-bg-2 px-4 py-3">
          <div className="grid grid-cols-2 items-end gap-4 sm:flex sm:flex-wrap sm:justify-between">
            <FieldSkeleton className="w-full sm:w-44" />
            <FieldSkeleton className="w-full sm:w-44" />
          </div>
        </div>
      )}
      <FlashcardGridSkeleton />
    </>
  );
}

function DeckPageSkeleton() {
  return (
    <div>
      <Line box="h-6" className="h-3.5 w-20" />
      <DeckHeaderSkeleton />
      <DeckCardsSkeleton />
    </div>
  );
}

export function ReviewCardSkeleton() {
  return (
    <>
      <div className="mt-2 flex h-8 shrink-0 items-center gap-3">
        <Skeleton className="h-1.5 flex-1" />
        <Skeleton className="h-3 w-9" />
        <Skeleton className="h-5 w-14" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col py-3 sm:py-4">
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 border border-border-strong bg-paper px-5">
          <Skeleton className="h-6 w-full max-w-80" />
          <Skeleton className="h-6 w-1/2 max-w-48" />
        </div>
      </div>
      <div className="flex h-14 shrink-0 gap-2 box-content pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-5">
        <Skeleton className="w-12" />
        <Skeleton className="flex-1" />
        <Skeleton className="w-12" />
      </div>
    </>
  );
}

function ReviewPageSkeleton({ backLink, title = "Review" }: { backLink: boolean; title?: string }) {
  return (
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col px-4 pt-3 sm:px-6 sm:pt-5">
      <div className="flex shrink-0 items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          {backLink && <Line box="h-6" className="h-3.5 w-24" />}
          <SessionTitle>{title}</SessionTitle>
        </div>
        {!backLink && <Skeleton className="h-7 w-28 sm:mt-1" />}
      </div>
      <ReviewCardSkeleton />
    </div>
  );
}

const GRAPH_FALLBACK_NODES = [0, 188, 376].map((y) => ({ x: 0, y }));
const GRAPH_DEFAULT_VIEWPORT = { x: 48, y: 72, zoom: 1 };
const GRAPH_SKELETON_NODE_LIMIT = 40;

export function GraphSkeleton({
  viewport = GRAPH_DEFAULT_VIEWPORT,
  nodes,
}: {
  viewport?: { x: number; y: number; zoom: number };
  nodes?: { x: number; y: number }[];
}) {
  const placeholders = (nodes?.length ? nodes : GRAPH_FALLBACK_NODES).slice(
    0,
    GRAPH_SKELETON_NODE_LIMIT,
  );

  return (
    <div className="absolute inset-0 overflow-hidden">
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
        }}
      >
        {placeholders.map((node, i) => (
          <div
            key={i}
            className="absolute flex w-[240px] flex-col gap-2 border border-border bg-surface px-3.5 py-3"
            style={{ left: node.x, top: node.y, height: CARD_NODE_HEIGHT }}
          >
            <Skeleton className="h-5 w-14" />
            <Skeleton className="mt-1 h-3.5 w-full" />
            <Skeleton className="h-3.5 w-3/4" />
            <Skeleton className="mt-auto h-3 w-2/3" />
          </div>
        ))}
      </div>
      <div className="absolute left-[15px] top-[15px] flex gap-2">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-8 w-[198px]" />
      </div>
      <Skeleton className="absolute right-[15px] top-[15px] h-[30px] w-[105px]" />
      <Skeleton className="absolute bottom-[15px] right-[15px] h-[30px] w-[174px]" />
      <div className="absolute bottom-[15px] left-[15px] hidden h-[110px] w-40 border border-border bg-surface md:block" />
    </div>
  );
}

function GraphPageSkeleton() {
  return (
    <div className="relative h-full w-full bg-bg">
      <GraphSkeleton />
    </div>
  );
}

function SettingsSectionSkeleton({ rows, hintLines = 1 }: { rows: number; hintLines?: number }) {
  return (
    <section className="@container">
      <div className="grid gap-x-10 gap-y-4 @3xl:grid-cols-[240px_1fr]">
        <div className="pt-0.5">
          <Line box="h-5" className="h-3.5 w-32" />
          <Line box="mt-1 h-[18px]" className="h-3 w-full" />
          <Line box="h-[18px]" className="h-3 w-2/3" />
        </div>
        <div className="self-start border border-border bg-surface">
          {Array.from({ length: rows }).map((_, i) => (
            <div
              key={i}
              className={cn(
                "flex items-center justify-between gap-6 px-4 py-3.5",
                i < rows - 1 && "border-b border-border",
              )}
            >
              <div className="min-w-0 flex-1">
                <Line box="h-5" className="h-3.5 w-36" />
                <Line box="mt-0.5 h-5" className="h-3 w-3/5" />
                {hintLines > 1 && <Line box="h-5" className="h-3 w-2/5" />}
              </div>
              <Skeleton className="h-9 w-24 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function SettingsPageSkeleton() {
  return (
    <div className="pb-24">
      <header className="mb-8">
        <PageTitle>Settings</PageTitle>
      </header>
      <div className="flex flex-col gap-12">
        <div className="flex flex-wrap items-center gap-1">
          {[73, 61, 83, 55, 40, 31, 78].map((width) => (
            <div key={width} className="-mb-px flex h-[39px] items-center px-3">
              <Skeleton className="h-3.5" style={{ width }} />
            </div>
          ))}
        </div>
        <div className="space-y-10">
          <SettingsSectionSkeleton rows={1} hintLines={2} />
          <SettingsSectionSkeleton rows={6} />
        </div>
      </div>
    </div>
  );
}

export function StatsSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-busy>
      <span className="sr-only">Loading stats</span>
      <div className="border border-border bg-surface p-4 sm:p-5">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="mt-4 h-[74px] w-full" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, index) => (
          <div key={index} className="border border-border bg-surface p-4 sm:p-5">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="mt-4 h-32 w-full" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="border border-border bg-surface p-4 sm:p-5 lg:col-span-2">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="mt-4 h-20 w-full" />
        </div>
        <div className="border border-border bg-surface p-4 sm:p-5">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="mt-4 h-20 w-full" />
        </div>
      </div>
    </div>
  );
}

function StatsPageSkeleton() {
  return (
    <div>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <PageTitle>Stats</PageTitle>
          <p className="mt-1.5 text-sm text-muted">
            Your review history, workload, and card states in one place.
          </p>
        </div>
        <FieldSkeleton className="w-full sm:w-64" />
      </header>
      <StatsSkeleton />
    </div>
  );
}

function NarrowPageSkeleton({ title, description }: { title: string; description: string }) {
  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-6">
        <PageTitle>{title}</PageTitle>
        <p className="mt-1.5 text-sm text-muted">{description}</p>
      </header>
      <div className="space-y-4">
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    </div>
  );
}

export function PageSkeleton({ pathname }: { pathname: string }) {
  if (pathname === "/browse") return <BrowsePageSkeleton />;
  if (pathname === "/review") return <ReviewPageSkeleton backLink={false} />;
  if (pathname === "/stats") return <StatsPageSkeleton />;
  if (pathname === "/import") {
    return (
      <NarrowPageSkeleton
        title="Import from Anki"
        description="Bring your Anki decks into Armin."
      />
    );
  }
  if (pathname === "/ai-setup") {
    return (
      <NarrowPageSkeleton
        title="AI setup"
        description="Connect your AI assistant to make cards, organize decks, and quiz you."
      />
    );
  }
  if (pathname === "/connect-agent") {
    return (
      <NarrowPageSkeleton
        title="Connect an AI assistant"
        description="Review who is asking and what it can do. You can disconnect it later in Settings."
      />
    );
  }
  if (pathname.startsWith("/settings")) return <SettingsPageSkeleton />;
  if (pathname.startsWith("/deck/")) {
    if (pathname.endsWith("/graph")) return <GraphPageSkeleton />;
    if (pathname.endsWith("/review")) return <ReviewPageSkeleton backLink />;
    if (pathname.endsWith("/cram")) return <ReviewPageSkeleton backLink title="Cram" />;
    return <DeckPageSkeleton />;
  }
  return <DecksPageSkeleton />;
}
