import { defineConfig, loadEnv, lazyPlugins } from "vite-plus";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "ARMIN_");
  const node = mode === "node";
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
      tanstackStart({
        pages: ["/pricing", "/privacy", "/terms"].map((path) => ({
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
