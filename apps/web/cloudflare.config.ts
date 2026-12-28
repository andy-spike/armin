import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "armin-web",
    compatibilityDate: "2026-10-19",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "@tanstack/react-start/server-entry",
    domains: ["armincards.app"],
    observability: { enabled: true },
  },
});
