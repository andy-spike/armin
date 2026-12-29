import { createFileRoute, notFound } from "@tanstack/react-router";
import { DocsPage } from "@/features/docs/docs-page";
import { getDocBySlug, normalizeDocSlug } from "@/features/docs/docs";

export const Route = createFileRoute("/docs/$")({
  staticData: { site: true },
  ssr: true,
  headers: () => ({ "Cache-Control": "public, max-age=300, s-maxage=300" }),
  loader: ({ params }) => {
    const doc = getDocBySlug(normalizeDocSlug(params._splat));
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
  component: DocsSlugRoute,
});

function DocsSlugRoute() {
  const { slug } = Route.useLoaderData();
  const doc = getDocBySlug(slug);
  if (!doc) return null;
  return <DocsPage doc={doc} />;
}
