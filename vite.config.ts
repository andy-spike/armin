import { defineConfig } from "vite-plus";

const ignored = [
  ".anki-kit-build/**",
  "**/convex/_generated/**",
  "**/routeTree.gen.ts",
  "apps/mobile/.one/**",
  "apps/mobile/routes/routes.d.ts",
  "apps/mobile/components/brand-paths.ts",
  "apps/web/src/components/brand-paths.ts",
  "apps/docs/**",
  "docs/surface-index.md",
  ".agents/**",
  ".claude/**",
  "skills-lock.json",
];

export default defineConfig({
  fmt: {
    ignorePatterns: ignored,
  },
  lint: {
    plugins: ["eslint", "typescript", "import", "unicorn", "oxc", "react", "jsx-a11y"],
    categories: { correctness: "error" },
    jsPlugins: [
      { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
      { name: "armin", specifier: "./scripts/oxlint/armin-plugin.mjs" },
    ],
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
      "armin/no-comments": "error",
      "armin/no-chained-type-assertions": "error",
      "react/refs": "error",
      "react/set-state-in-effect": "error",
      "react/incompatible-library": "off",
      "jsx-a11y/no-autofocus": "off",
      "jsx-a11y/prefer-tag-over-role": "off",
    },
    overrides: [
      {
        files: ["packages/core/src/**/*.{ts,tsx}"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              patterns: [
                {
                  group: ["node:*"],
                  message: "@armin/core must stay portable and cannot import Node.js APIs.",
                },
                {
                  group: ["convex", "convex/*", "@armin/backend", "@armin/backend/*"],
                  message: "@armin/core cannot depend on Convex or @armin/backend.",
                },
                {
                  group: ["react", "react-*"],
                  message: "@armin/core is shared domain logic and cannot import React.",
                },
              ],
            },
          ],
        },
      },
      {
        files: ["apps/web/src/**/*.{ts,tsx}"],
        rules: {
          "armin/no-native-title": "error",
          "no-restricted-imports": [
            "error",
            {
              paths: [
                {
                  name: "convex/react",
                  importNames: ["useQuery", "useMutation", "useAction", "usePaginatedQuery"],
                  message:
                    "Use TanStack Query with @/lib/data/queries and @/lib/data/use-armin-mutation instead of convex/react hooks.",
                },
              ],
              patterns: [
                {
                  group: ["@radix-ui/*"],
                  message:
                    "Use Base UI primitives in apps/web/src/components/ui/ instead of Radix.",
                },
                {
                  group: ["@armin/backend/*", "!@armin/backend/api", "!@armin/backend/types"],
                  message: "Clients may import only @armin/backend/api and @armin/backend/types.",
                },
                {
                  group: ["**/packages/backend/**"],
                  message:
                    "Import @armin/backend/api or @armin/backend/types instead of backend internals.",
                },
              ],
            },
          ],
        },
      },
      {
        files: ["apps/mobile/**/*.{ts,tsx}"],
        rules: {
          "typescript/no-misused-spread": "off",
          "no-restricted-imports": [
            "error",
            {
              patterns: [
                {
                  group: ["react-native", "react-native/*"],
                  message: "Armin mobile uses One with HTML/CSS and one/ui, never React Native.",
                },
                {
                  group: ["@armin/backend/*", "!@armin/backend/api", "!@armin/backend/types"],
                  message: "Clients may import only @armin/backend/api and @armin/backend/types.",
                },
                {
                  group: ["**/packages/backend/**"],
                  message:
                    "Import @armin/backend/api or @armin/backend/types instead of backend internals.",
                },
              ],
            },
          ],
        },
      },
      {
        files: ["packages/backend/convex/**/*.ts"],
        rules: {
          "armin/no-derived-table-writes": "error",
          "armin/no-storage-get-url": "error",
          "no-restricted-imports": [
            "error",
            {
              paths: ["./_generated/server", "../_generated/server"].map((name) => ({
                name,
                importNames: ["mutation", "internalMutation"],
                message: "Import mutation builders from convex/functions.ts.",
              })),
            },
          ],
        },
      },
      {
        files: ["packages/backend/convex/functions.ts"],
        rules: {
          "no-restricted-imports": "off",
        },
      },
      {
        files: [
          "packages/backend/convex/model/summaries.ts",
          "packages/backend/convex/model/deckSizes.ts",
          "packages/backend/convex/model/performance.ts",
          "packages/backend/convex/deletion.ts",
          "packages/backend/convex/performance.ts",
        ],
        rules: {
          "armin/no-derived-table-writes": "off",
        },
      },
    ],
    ignorePatterns: ignored,
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
});
