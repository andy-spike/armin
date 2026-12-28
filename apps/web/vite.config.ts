import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { defineConfig, loadEnv, lazyPlugins } from "vite-plus";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import mdx from "@mdx-js/rollup";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import rehypeSlug from "rehype-slug";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";

function discoverDocsPaths() {
  const root = join(import.meta.dirname, "src/content/docs");
  try {
    return readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith(".mdx"))
      .map((entry) => {
        const rel = relative(root, join(entry.parentPath, entry.name)).replace(/\\/g, "/");
        const slug = rel.replace(/(?:^|\/)index\.mdx$/, "").replace(/\.mdx$/, "");
        return slug ? `/docs/${slug}` : "/docs";
      })
      .sort();
  } catch {
    return [];
  }
}

function docsMdx() {
  const plugin = mdx({
    remarkPlugins: [remarkFrontmatter, [remarkMdxFrontmatter, { name: "frontmatter" }], remarkGfm],
    rehypePlugins: [rehypeSlug],
  });
  return {
    ...plugin,
    enforce: "pre" as const,
    transform(value: string, id: string) {
      if (id.includes("?raw")) return undefined;
      return plugin.transform(value, id);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "ARMIN_");
  const node = mode === "node";
  const staticPages = ["/pricing", "/privacy", "/terms", ...discoverDocsPaths()];
  return {
    server: {
      port: Number(process.env.ARMIN_WEB_PORT ?? env.ARMIN_WEB_PORT ?? 3000),
      strictPort: true,
    },
    resolve: { tsconfigPaths: true },
    ssr: {
      noExternal: true,
    },
    plugins: lazyPlugins(() => [
      tailwindcss(),
      ...(node ? [] : [cloudflare({ viteEnvironment: { name: "ssr" } })]),
      docsMdx(),
      tanstackStart({
        pages: staticPages.map((path) => ({
          path,
          prerender: {
            enabled: mode === "cloudflare",
            autoSubfolderIndex: false,
            crawlLinks: false,
          },
        })),
      }),
      react(),
    ]),
  };
});
