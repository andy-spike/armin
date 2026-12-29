import GithubSlugger from "github-slugger";
import type { MDXComponents, MDXProps } from "mdx/types";
import type { ComponentType } from "react";
import { PLAN_LIMITS } from "@armin/core/plans";
import { normalizeDocSlug } from "@/features/docs/docs-site";
import { formatStorage } from "@/lib/storage-size";

export interface DocHeading {
  depth: 2 | 3;
  id: string;
  text: string;
}

export interface DocNavLink {
  slug: string;
  path: string;
  label: string;
  title: string;
  description: string;
}

export interface DocNavGroup {
  id: string;
  label: string;
  href?: string;
  items: DocNavLink[];
}

export interface DocPage {
  slug: string;
  path: string;
  title: string;
  description: string;
  sidebarLabel: string;
  section: string;
  sectionLabel: string;
  sectionHref?: string;
  order: number;
  isSectionIndex: boolean;
  Component: ComponentType<MDXProps & { components?: MDXComponents }>;
  headings: DocHeading[];
  markdown: string;
  searchText: string;
  prev: DocNavLink | null;
  next: DocNavLink | null;
}

export interface DocSearchResult {
  page: DocPage;
  excerpt: string;
  heading?: DocHeading;
}

interface RawMdxModule {
  default: ComponentType<MDXProps & { components?: MDXComponents }>;
  frontmatter?: {
    title?: string;
    description?: string;
    sidebar?: {
      label?: string;
      order?: number;
      group?: {
        label?: string;
      };
    };
  };
}

const numberFormat = new Intl.NumberFormat("en-US");
const formatCount = (value: number) => numberFormat.format(value);

export const PLAN_LIMIT_ROWS = [
  {
    label: "Cards",
    free: formatCount(PLAN_LIMITS.free.flashcards),
    pro: formatCount(PLAN_LIMITS.pro.flashcards),
  },
  {
    label: "Review units",
    free: formatCount(PLAN_LIMITS.free.reviewUnits),
    pro: formatCount(PLAN_LIMITS.pro.reviewUnits),
  },
  {
    label: "Decks",
    free: formatCount(PLAN_LIMITS.free.decks),
    pro: formatCount(PLAN_LIMITS.pro.decks),
  },
  {
    label: "Images and audio",
    free: formatStorage(PLAN_LIMITS.free.mediaBytes),
    pro: formatStorage(PLAN_LIMITS.pro.mediaBytes),
  },
  {
    label: "Cards created by assistants, per month",
    free: formatCount(PLAN_LIMITS.free.agentCardsPerMonth),
    pro: formatCount(PLAN_LIMITS.pro.agentCardsPerMonth),
  },
  {
    label: "Concept card exercises, per month",
    free:
      PLAN_LIMITS.free.conceptVariantsPerMonth === 0
        ? "None"
        : formatCount(PLAN_LIMITS.free.conceptVariantsPerMonth),
    pro: formatCount(PLAN_LIMITS.pro.conceptVariantsPerMonth),
  },
];

function planLimitsMarkdown() {
  const rows = PLAN_LIMIT_ROWS.map((row) => `| ${row.label} | ${row.free} | ${row.pro} |`);
  return ["| Limit | Free | Pro |", "| --- | --- | --- |", ...rows].join("\n");
}

function stripFrontmatter(source: string) {
  return source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, "").trim();
}

function inlinePlainText(text: string) {
  return text
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_~]+/g, "")
    .replace(/<[^>]+>/g, "")
    .trim();
}

function extractHeadings(body: string) {
  const slugger = new GithubSlugger();
  const headings: DocHeading[] = [];
  let inFence = false;
  for (const line of body.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = /^(#{2,3})\s+(.+?)\s*#*$/.exec(line);
    if (!match) continue;
    const depth = match[1]!.length as 2 | 3;
    const text = inlinePlainText(match[2]!);
    if (!text) continue;
    headings.push({ depth, id: slugger.slug(text), text });
  }
  return headings;
}

function toCleanMarkdown(title: string, description: string, rawBody: string) {
  const body = rawBody
    .replace(/<PlanLimitsTable\s*\/>/g, planLimitsMarkdown())
    .replace(/<MathPreview\s+tex="([^"]+)"(?:\s+display)?\s*\/>/g, "`$1`")
    .replace(
      /<Card\s+title="([^"]+)"\s+href="([^"]+)"[^>]*>([\s\S]*?)<\/Card>/g,
      (_m, cardTitle: string, href: string, inner: string) =>
        `- [${cardTitle}](${href}): ${inner.trim().replace(/\s+/g, " ")}`,
    )
    .replace(/<\/?CardGrid[^>]*>/g, "")
    .replace(
      /<Step\s+title="([^"]+)"[^>]*>([\s\S]*?)<\/Step>/g,
      (_m, stepTitle: string, inner: string) =>
        `### ${stepTitle}\n\n${inner.trim().replace(/^[ \t]+/gm, "")}\n`,
    )
    .replace(/<\/?Steps[^>]*>/g, "")
    .replace(
      /<TabItem\s+label="([^"]+)"[^>]*>([\s\S]*?)<\/TabItem>/g,
      (_m, label: string, inner: string) =>
        `### ${label}\n\n${inner.trim().replace(/^[ \t]+/gm, "")}\n`,
    )
    .replace(/<\/?Tabs[^>]*>/g, "")
    .replace(/<Aside[^>]*>([\s\S]*?)<\/Aside>/g, (_m, inner: string) =>
      inner
        .trim()
        .split(/\r?\n/)
        .map((line) => `> ${line.trim()}`)
        .join("\n"),
    )
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return `# ${title}\n\n${description}\n\n${body}\n`;
}

function toSearchText(markdown: string) {
  return markdown
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```[^\n]*/g, " "))
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#>*_`|~-]{2,}/g, " ")
    .replace(/[#>*_`|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export { normalizeDocSlug };

function filePathToSlug(filePath: string) {
  const rel = filePath.replace(/^.*\/content\/docs\//, "");
  return rel.replace(/(?:^|\/)index\.mdx$/, "").replace(/\.mdx$/, "");
}

const SECTION_META: Record<string, { label: string; order: number; href?: string }> = {
  start: { label: "Start", order: 0 },
  guides: { label: "Guides", order: 1, href: "/docs/guides" },
  reference: { label: "Reference", order: 2, href: "/docs/reference" },
};

const mdxModules = import.meta.glob<RawMdxModule>("../../content/docs/**/*.mdx", { eager: true });
const rawModules = import.meta.glob<string>("../../content/docs/**/*.mdx", {
  query: "?raw",
  import: "default",
  eager: true,
});

const rawPages = Object.entries(mdxModules).map(([filePath, mod]) => {
  const slug = filePathToSlug(filePath);
  const path = slug ? `/docs/${slug}` : "/docs";
  const isRootIndex = slug === "";
  const isSectionIndex = !isRootIndex && filePath.endsWith("/index.mdx");
  const segment = slug.includes("/") ? slug.split("/")[0]! : isSectionIndex ? slug : "start";
  const section = segment in SECTION_META ? segment : "start";
  const sectionMeta = SECTION_META[section]!;
  const title = mod.frontmatter?.title ?? slug;
  const description = mod.frontmatter?.description ?? "";
  const sidebarLabel = mod.frontmatter?.sidebar?.label ?? title;
  const order = mod.frontmatter?.sidebar?.order ?? 99;
  const rawSource = rawModules[filePath] ?? "";
  const body = stripFrontmatter(rawSource);
  const headings = extractHeadings(body);
  const markdown = toCleanMarkdown(title, description, body);
  const searchText = toSearchText(markdown);

  return {
    slug,
    path,
    title,
    description,
    sidebarLabel,
    section,
    sectionLabel: sectionMeta.label,
    sectionHref: sectionMeta.href,
    order,
    isSectionIndex,
    Component: mod.default,
    headings,
    markdown,
    searchText,
    prev: null as DocNavLink | null,
    next: null as DocNavLink | null,
  };
});

const sortedNavPages = rawPages
  .filter((page) => !page.isSectionIndex)
  .toSorted((a, b) => {
    const secDiff = (SECTION_META[a.section]?.order ?? 99) - (SECTION_META[b.section]?.order ?? 99);
    if (secDiff !== 0) return secDiff;
    if (a.order !== b.order) return a.order - b.order;
    return a.title.localeCompare(b.title);
  });

const toNavLink = (page: DocPage) => ({
  slug: page.slug,
  path: page.path,
  label: page.sidebarLabel,
  title: page.title,
  description: page.description,
});

sortedNavPages.forEach((page, index) => {
  const prevPage = sortedNavPages[index - 1];
  const nextPage = sortedNavPages[index + 1];
  page.prev = prevPage ? toNavLink(prevPage) : null;
  page.next = nextPage ? toNavLink(nextPage) : null;
});

const docsBySlug = new Map<string, DocPage>();
for (const page of rawPages) {
  docsBySlug.set(page.slug, page);
}

export const DOCS_NAV: DocNavGroup[] = Object.entries(SECTION_META)
  .toSorted(([, a], [, b]) => a.order - b.order)
  .map(([id, meta]) => ({
    id,
    label: meta.label,
    href: meta.href,
    items: sortedNavPages.filter((page) => page.section === id).map(toNavLink),
  }))
  .filter((group) => group.items.length > 0);

export function getAllDocs() {
  return sortedNavPages;
}

export function getDocBySlug(slug: string) {
  return docsBySlug.get(normalizeDocSlug(slug)) ?? null;
}

function makeExcerpt(text: string, terms: string[]) {
  const lower = text.toLowerCase();
  let matchIndex = -1;
  for (const term of terms) {
    const idx = lower.indexOf(term);
    if (idx !== -1 && (matchIndex === -1 || idx < matchIndex)) {
      matchIndex = idx;
    }
  }
  if (matchIndex === -1) return text.slice(0, 140);
  const start = Math.max(0, matchIndex - 48);
  const end = Math.min(text.length, matchIndex + 112);
  const prefix = start > 0 ? "…" : "";
  const suffix = end < text.length ? "…" : "";
  return `${prefix}${text.slice(start, end).trim()}${suffix}`;
}

export function searchDocs(query: string) {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) {
    return sortedNavPages.slice(0, 6).map((page) => ({
      page,
      excerpt: page.description,
    }));
  }
  const terms = trimmed.split(/\s+/).filter(Boolean);
  const scored: { score: number; result: DocSearchResult }[] = [];

  for (const page of sortedNavPages) {
    const titleLower = page.title.toLowerCase();
    const descLower = page.description.toLowerCase();
    const textLower = page.searchText.toLowerCase();
    if (!terms.every((term) => textLower.includes(term) || titleLower.includes(term))) continue;

    let score = 0;
    if (titleLower === trimmed) score += 120;
    else if (titleLower.includes(trimmed)) score += 60;
    if (descLower.includes(trimmed)) score += 25;

    let matchingHeading: DocHeading | undefined;
    for (const heading of page.headings) {
      const hLower = heading.text.toLowerCase();
      if (terms.every((term) => hLower.includes(term))) {
        score += 35;
        matchingHeading ??= heading;
      }
    }

    for (const term of terms) {
      if (titleLower.includes(term)) score += 20;
      if (descLower.includes(term)) score += 10;
      if (textLower.includes(term)) score += 4;
    }

    scored.push({
      score,
      result: {
        page,
        heading: matchingHeading,
        excerpt: makeExcerpt(page.searchText, terms),
      },
    });
  }

  return scored
    .toSorted((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((entry) => entry.result);
}

export function buildLlmsTxt(origin: string) {
  const base = origin.replace(/\/$/, "");
  const sections = DOCS_NAV.map((group) => {
    const lines = group.items.map(
      (item) => `- [${item.title}](${base}${item.path}): ${item.description}`,
    );
    return `## ${group.label}\n\n${lines.join("\n")}`;
  });
  return [
    "# Armin Documentation",
    "",
    "> Armin is a spaced-repetition flashcard app where cards form a prerequisite graph and FSRS schedules every review.",
    "",
    `Full documentation in a single file: ${base}/docs/llms-full.txt`,
    "",
    ...sections,
    "",
  ].join("\n");
}

export function buildLlmsFullTxt(origin: string) {
  const base = origin.replace(/\/$/, "");
  const header = [
    "# Armin Documentation",
    "",
    "> Armin is a spaced-repetition flashcard app where cards form a prerequisite graph and FSRS schedules every review.",
    "",
    `Source: ${base}/docs`,
  ].join("\n");

  const pages = sortedNavPages.map(
    (page) => `---\nURL: ${base}${page.path}\n---\n\n${page.markdown.trim()}`,
  );

  return `${header}\n\n${pages.join("\n\n")}\n`;
}
