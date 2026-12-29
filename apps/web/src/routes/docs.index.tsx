import { createFileRoute, notFound } from "@tanstack/react-router";
import { DocsPage } from "@/features/docs/docs-page";
import { getDocBySlug } from "@/features/docs/docs";

export const Route = createFileRoute("/docs/")({
  staticData: { site: true },
  ssr: true,
  headers: () => ({ "Cache-Control": "public, max-age=300, s-maxage=300" }),
  loader: () => {
    const doc = getDocBySlug("");
    if (!doc) throw notFound();
    return { slug: doc.slug, title: doc.title, description: doc.description };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `${loaderData.title} · Armin Docs` : "Docs · Armin" },
      ...(loaderData?.description
        ? [{ name: "description", content: loaderData.description }]
        : []),
    ],
  }),
  component: DocsIndexRoute,
});

function DocsIndexRoute() {
  const doc = getDocBySlug("");
  if (!doc) return null;
  return <DocsPage doc={doc} />;
}
