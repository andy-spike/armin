import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, relative } from "node:path";

const root = join(import.meta.dirname, "..");
const outPath = join(root, "docs/surface-index.md");

function collectConvexPublicApi() {
  const dir = join(root, "packages/backend/convex");
  const rows = [];
  const exportRe = /export\s+const\s+(\w+)\s*=\s*(query|mutation|action)\s*\(/g;
  for (const file of readdirSync(dir).sort()) {
    if (!file.endsWith(".ts")) continue;
    const mod = file.slice(0, -3);
    const text = readFileSync(join(dir, file), "utf8");
    for (const match of text.matchAll(exportRe)) {
      rows.push({
        ref: `api.${mod}.${match[1]}`,
        kind: match[2],
        file: `packages/backend/convex/${file}`,
      });
    }
  }
  return rows;
}

function extractObjectBlock(text, constName) {
  const startRe = new RegExp(`export\\s+const\\s+${constName}\\b[^=]*=\\s*\\{`);
  const startMatch = startRe.exec(text);
  if (!startMatch) return "";
  let index = startMatch.index + startMatch[0].length;
  let depth = 1;
  while (index < text.length && depth > 0) {
    const ch = text[index];
    if (ch === "{") depth++;
    else if (ch === "}") depth--;
    index++;
  }
  return text.slice(startMatch.index + startMatch[0].length, index - 1);
}

export function collectObjectStringValues(filePath, constName) {
  const text = readFileSync(filePath, "utf8");
  const block = extractObjectBlock(text, constName);
  const result = new Map();
  const entryRe = /^\s*["']?([A-Za-z0-9_]+)["']?\s*:\s*["']([^"']+)["']/gm;
  for (const match of block.matchAll(entryRe)) {
    result.set(match[1], match[2]);
  }
  return result;
}

function collectMcpTools() {
  const authoringScopes = collectObjectStringValues(
    join(root, "packages/backend/convex/model/agentTools.ts"),
    "agentToolScopes",
  );
  const importScopes = collectObjectStringValues(
    join(root, "packages/backend/convex/model/agentImportTools.ts"),
    "agentImportToolScopes",
  );
  const tools = [];
  for (const [name, scope] of [...authoringScopes.entries(), ...importScopes.entries()]) {
    tools.push({ name, scope });
  }
  return tools.sort((a, b) => a.scope.localeCompare(b.scope) || a.name.localeCompare(b.name));
}

function collectExportedSymbols(filePath) {
  const text = readFileSync(filePath, "utf8");
  const names = new Set();
  const declRe =
    /^export\s+(?:default\s+)?(?:async\s+)?(?:function|const|let|class|interface|type|enum)\s+([A-Za-z_][A-Za-z0-9_]*)/gm;
  for (const match of text.matchAll(declRe)) names.add(match[1]);

  const listRe = /^export\s+(?:type\s+)?\{([^}]+)\}/gm;
  for (const match of text.matchAll(listRe)) {
    for (const part of match[1].split(",")) {
      const cleaned = part
        .replace(/^\s*type\s+/, "")
        .trim()
        .split(/\s+as\s+/);
      const name = (cleaned[1] ?? cleaned[0] ?? "").trim();
      if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) names.add(name);
    }
  }
  return [...names].sort((a, b) => a.localeCompare(b));
}

function collectCoreExports() {
  const pkg = JSON.parse(readFileSync(join(root, "packages/core/package.json"), "utf8"));
  const entries = [];
  for (const [subpath, target] of Object.entries(pkg.exports ?? {})) {
    const specifier = subpath === "." ? "@armin/core" : `@armin/core/${subpath.slice(2)}`;
    const full = join(root, "packages/core", target);
    const symbols = existsSync(full) ? collectExportedSymbols(full) : [];
    entries.push({ specifier, target, symbols });
  }
  return entries;
}

function collectUiPrimitives() {
  const dir = join(root, "apps/web/src/components/ui");
  const primitives = [];
  for (const file of readdirSync(dir).sort()) {
    if (!file.endsWith(".tsx") && !file.endsWith(".ts")) continue;
    const full = join(dir, file);
    const symbols = collectExportedSymbols(full);
    primitives.push({
      module: `@/components/ui/${basename(file).replace(/\.tsx?$/, "")}`,
      symbols,
    });
  }
  return primitives;
}

function collectWebFeatures() {
  const dir = join(root, "apps/web/src/features");
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const folder = join(dir, entry.name);
      const files = readdirSync(folder).sort();
      return { name: entry.name, count: files.length, files };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

function collectWebRoutes() {
  const dir = join(root, "apps/web/src/routes");
  const routes = [];
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) {
        const text = readFileSync(full, "utf8");
        const match = /createFileRoute\(\s*["']([^"']+)["']\s*\)/.exec(text);
        const rel = relative(root, full).replace(/\\/g, "/");
        routes.push({ route: match ? match[1] : "(root)", file: rel });
      }
    }
  };
  walk(dir);
  return routes.sort((a, b) => a.route.localeCompare(b.route) || a.file.localeCompare(b.file));
}

function collectWebQueries() {
  const file = join(root, "apps/web/src/lib/data/queries.ts");
  return existsSync(file) ? collectExportedSymbols(file) : [];
}

function collectThemeTokens() {
  const file = join(root, "apps/web/src/styles/tokens.css");
  if (!existsSync(file)) return [];
  const text = readFileSync(file, "utf8");
  const tokens = [];
  for (const match of text.matchAll(/^\s*(--(?:color|shadow|font|text|ease)-[a-z0-9-]+):/gm)) {
    tokens.push(match[1]);
  }
  return tokens;
}

function collectKeybindingCommands() {
  const file = join(root, "apps/web/src/lib/keybindings/registry.ts");
  if (!existsSync(file)) return [];
  const text = readFileSync(file, "utf8");
  const items = [];
  const blockRe =
    /id:\s*"([^"]+)",\s*scope:\s*"([^"]+)",[\s\S]*?label:\s*"([^"]+)",\s*defaultBinding:\s*"([^"]+)"/g;
  for (const match of text.matchAll(blockRe)) {
    items.push({ id: match[1], scope: match[2], label: match[3], binding: match[4] });
  }
  return items;
}

export function buildSurfaceIndex() {
  const convex = collectConvexPublicApi();
  const mcp = collectMcpTools();
  const core = collectCoreExports();
  const ui = collectUiPrimitives();
  const features = collectWebFeatures();
  const routes = collectWebRoutes();
  const queries = collectWebQueries();
  const tokens = collectThemeTokens();
  const commands = collectKeybindingCommands();

  const lines = [
    "# Armin Surface Index",
    "",
    "Generated by `pnpm surface:index`. Search with `rg <name> docs/surface-index.md` before adding a new endpoint, helper, route, token, or UI primitive.",
    "",
    "## Public Convex API (`@armin/backend/api`)",
    "",
    ...convex.map((row) => `- \`${row.ref}\` (${row.kind}) — \`${row.file}\``),
    "",
    "## MCP Tools (`packages/backend/convex/mcp.ts`)",
    "",
    ...mcp.map((tool) => `- \`${tool.name}\` (\`${tool.scope}\`)`),
    "",
    "## Shared Domain Exports (`@armin/core`)",
    "",
    ...core.map(
      (entry) =>
        `- \`${entry.specifier}\` (\`packages/core/${entry.target.replace(/^\.\//, "")}\`): ${entry.symbols.map((s) => `\`${s}\``).join(", ")}`,
    ),
    "",
    "## Web Feature Slices (`apps/web/src/features/`)",
    "",
    ...features.map(
      (f) =>
        `- \`@/features/${f.name}/\` (${f.count} files): ${f.files.map((name) => `\`${name}\``).join(", ")}`,
    ),
    "",
    "## Web Routes (`apps/web/src/routes/`)",
    "",
    ...routes.map((r) => `- \`${r.route}\` — \`${r.file}\``),
    "",
    "## Web Query & Prefetch Factories (`@/lib/data/queries`)",
    "",
    `- ${queries.map((q) => `\`${q}\``).join(", ")}`,
    "",
    "## Web UI Primitives (`apps/web/src/components/ui/`)",
    "",
    ...ui.map(
      (entry) => `- \`${entry.module}\`: ${entry.symbols.map((s) => `\`${s}\``).join(", ")}`,
    ),
    "",
    "## Web Semantic Tokens (`apps/web/src/styles/tokens.css`)",
    "",
    `- ${tokens.map((t) => `\`${t}\``).join(", ")}`,
    "",
    "## Web Keyboard Shortcuts (`@/lib/keybindings/registry`)",
    "",
    ...commands.map((c) => `- \`${c.id}\` (\`${c.scope}\`, default \`${c.binding}\`) — ${c.label}`),
    "",
  ];
  return lines.join("\n");
}

if (process.argv[1]?.endsWith("generate-surface-index.mjs")) {
  const content = buildSurfaceIndex();
  if (process.argv.includes("--check")) {
    const current = existsSync(outPath) ? readFileSync(outPath, "utf8") : "";
    if (current !== content) {
      console.error("docs/surface-index.md is out of date. Run `pnpm surface:index`.");
      process.exit(1);
    }
    console.log("docs/surface-index.md is up to date.");
  } else {
    mkdirSync(join(root, "docs"), { recursive: true });
    writeFileSync(outPath, content);
    console.log("Wrote docs/surface-index.md");
  }
}
