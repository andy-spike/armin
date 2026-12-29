import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { buildSurfaceIndex, collectObjectStringValues } from "./generate-surface-index.mjs";

const root = join(import.meta.dirname, "..");
const MAX_LINES = 800;
const MAX_FOLDER_FILES = 25;
const MAX_UI_PRIMITIVES_FILES = 45;
const MAX_AGENTS_MD_BYTES = 4096;
const MAX_DOCS_BYTES = 256 * 1024;
const EXCEPTIONS_PATH = join(root, "scripts/file-size-exceptions.txt");
const SURFACE_INDEX_PATH = join(root, "docs/surface-index.md");

const PUBLIC_CONVEX_ENDPOINTS = new Set(["account.ts:authFeatures", "concepts.ts:availability"]);

const ACCESS_HELPER_RE =
  /\b(getViewer|readableLibrary|writableLibrary|owned|ownedOrFail|readableDeck|authComponent)\b/;

const DESIGN_EXCLUDED_RE =
  /^apps\/web\/src\/(?:features\/(?:landing|site|docs|sandbox)\/|features\/settings\/theme-settings\.tsx$|components\/brand-paths\.ts$)/;

const COLOR_LITERAL_RE = /(#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch)\()/g;
const TAILWIND_PALETTE_RE =
  /\b(?:bg|text|border|ring)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3}\b/g;
const GRADIENT_RE = /\b(?:bg-gradient-|bg-linear-|bg-radial-|linear-gradient|radial-gradient)\b/g;
const NON_SEMANTIC_SHADOW_RE = /\bshadow-(?:xs|sm|md|lg|xl|2xl)\b/g;

const SKIP_GENERATED_RE =
  /(^|\/)(node_modules|_generated|\.one|\.expo|dist|\.anki-kit-build|patches)\/|routeTree\.gen\.ts$|brand-paths\.ts$|routes\.d\.ts$|^apps\/docs\//;

const violations = [];

function fail(check, file, message) {
  violations.push(`[${check}] ${file}: ${message}`);
}

function trackedFiles() {
  const out = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], {
    cwd: root,
    encoding: "utf8",
  });
  return out
    .split("\n")
    .filter(Boolean)
    .filter((file) => existsSync(join(root, file)))
    .filter((file) => !SKIP_GENERATED_RE.test(file));
}

function readExceptions() {
  if (!existsSync(EXCEPTIONS_PATH)) return new Map();
  const map = new Map();
  for (const raw of readFileSync(EXCEPTIONS_PATH, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const [file, limit] = line.split(/\s+/);
    if (file && limit) map.set(file, Number(limit));
  }
  return map;
}

function extractBalanced(text, openIndex, openChar, closeChar) {
  let index = openIndex + 1;
  let depth = 1;
  while (index < text.length && depth > 0) {
    const ch = text[index];
    if (ch === "'" || ch === '"' || ch === "`") {
      const quote = ch;
      index++;
      while (index < text.length) {
        if (text[index] === "\\") {
          index += 2;
          continue;
        }
        if (text[index] === quote) break;
        index++;
      }
    } else if (ch === openChar) {
      depth++;
    } else if (ch === closeChar) {
      depth--;
    }
    index++;
  }
  return text.slice(openIndex, index);
}

function countLines(text) {
  if (!text) return 0;
  return text.endsWith("\n") ? text.slice(0, -1).split("\n").length : text.split("\n").length;
}

function checkFileSizes(files, updateExceptions) {
  const exceptions = readExceptions();
  const nextExceptions = new Map();
  const sourceFiles = files.filter(
    (file) => /^(apps|packages|scripts)\//.test(file) && /\.(ts|tsx|js|mjs|cjs|css)$/.test(file),
  );

  for (const file of sourceFiles) {
    const lineCount = countLines(readFileSync(join(root, file), "utf8"));
    const limit = exceptions.get(file);
    if (lineCount > MAX_LINES) {
      if (limit === undefined) {
        fail(
          "file-size",
          file,
          `${lineCount} lines exceeds the ${MAX_LINES}-line limit. Split the file instead of growing it.`,
        );
      } else if (lineCount > limit) {
        fail(
          "file-size",
          file,
          `${lineCount} lines exceeds its ratcheted ceiling of ${limit} in scripts/file-size-exceptions.txt.`,
        );
      } else {
        nextExceptions.set(file, Math.min(limit, lineCount));
      }
    }
  }

  for (const [file] of exceptions) {
    if (!sourceFiles.includes(file)) continue;
    const lineCount = countLines(readFileSync(join(root, file), "utf8"));
    const limit = exceptions.get(file);
    if (lineCount <= MAX_LINES && !updateExceptions) {
      fail(
        "file-size",
        file,
        `now ${lineCount} lines (<= ${MAX_LINES}). Run \`node scripts/guardrails.mjs --update-exceptions\` to remove the stale exception.`,
      );
    } else if (lineCount < limit && !updateExceptions) {
      fail(
        "file-size",
        file,
        `shrank to ${lineCount} lines (ceiling ${limit}). Run \`node scripts/guardrails.mjs --update-exceptions\` to ratchet the ceiling down.`,
      );
    }
  }

  if (updateExceptions) {
    const sorted = [...nextExceptions.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    );
    const body = sorted.map(([file, count]) => `${file} ${count}`).join("\n");
    writeFileSync(EXCEPTIONS_PATH, body ? `${body}\n` : "");
    console.log("Updated scripts/file-size-exceptions.txt");
  }
}

function checkFolderBreadth(files) {
  const counts = new Map();
  for (const file of files) {
    if (!file.startsWith("apps/web/src/")) continue;
    const folder = dirname(file);
    counts.set(folder, (counts.get(folder) ?? 0) + 1);
  }
  for (const [folder, count] of counts) {
    const cap =
      folder === "apps/web/src/components/ui" ? MAX_UI_PRIMITIVES_FILES : MAX_FOLDER_FILES;
    if (count > cap) {
      fail(
        "folder-shape",
        folder,
        `contains ${count} files (limit ${cap}). Group files into feature slices under apps/web/src/features/ or focused subfolders.`,
      );
    }
  }
}

function checkCssAndShellComments(files) {
  for (const file of files) {
    if (file.endsWith(".css")) {
      const text = readFileSync(join(root, file), "utf8");
      const match = /\/\*[\s\S]*?\*\//.exec(text);
      if (match) {
        const line = text.slice(0, match.index).split("\n").length;
        fail(
          "no-comments",
          `${file}:${line}`,
          "Remove CSS comments; keep styles self-explanatory.",
        );
      }
    }
    if (file.endsWith(".sh")) {
      const lines = readFileSync(join(root, file), "utf8").split("\n");
      for (let i = 0; i < lines.length; i++) {
        if (i === 0 && lines[i].startsWith("#!")) continue;
        if (/^\s*#/.test(lines[i])) {
          fail(
            "no-comments",
            `${file}:${i + 1}`,
            "Remove shell comments; only the #! shebang is allowed.",
          );
          break;
        }
      }
    }
  }
}

function checkBackendAuthz() {
  const dir = join(root, "packages/backend/convex");
  const fnRe = /(?:async\s+)?function\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/g;
  const internalRe =
    /export\s+const\s+(\w+)\s*=\s*(?:internalQuery|internalMutation|internalAction)\s*\(/g;
  const exportRe = /export\s+const\s+(\w+)\s*=\s*(query|mutation|action)\s*\(/g;

  for (const file of readdirSync(dir).sort()) {
    if (!file.endsWith(".ts")) continue;
    const mod = file.slice(0, -3);
    const text = readFileSync(join(dir, file), "utf8");

    const localInternalsWithAccess = new Set();
    for (const match of text.matchAll(internalRe)) {
      const openParen = match.index + match[0].length - 1;
      const body = extractBalanced(text, openParen, "(", ")");
      if (ACCESS_HELPER_RE.test(body)) {
        localInternalsWithAccess.add(match[1]);
      }
    }

    const callsInternalWithAccess = (body) =>
      [...localInternalsWithAccess].some((internalName) =>
        new RegExp(`\\binternal\\.${mod}\\.${internalName}\\b`).test(body),
      );

    const localHelpersWithAccess = new Set();
    for (const match of text.matchAll(fnRe)) {
      const braceIndex = text.indexOf("{", match.index + match[0].length);
      if (braceIndex < 0) continue;
      const body = extractBalanced(text, braceIndex, "{", "}");
      if (ACCESS_HELPER_RE.test(body) || callsInternalWithAccess(body)) {
        localHelpersWithAccess.add(match[1]);
      }
    }

    for (const match of text.matchAll(exportRe)) {
      const name = match[1];
      const kind = match[2];
      const key = `${file}:${name}`;
      if (PUBLIC_CONVEX_ENDPOINTS.has(key)) continue;
      const openParen = match.index + match[0].length - 1;
      const body = extractBalanced(text, openParen, "(", ")");
      const direct = ACCESS_HELPER_RE.test(body) || callsInternalWithAccess(body);
      const viaHelper = [...localHelpersWithAccess].some((helper) =>
        new RegExp(`\\b${helper}\\s*\\(`).test(body),
      );
      if (!direct && !viaHelper) {
        fail(
          "backend-authz",
          `packages/backend/convex/${file}`,
          `Exported ${kind} "${name}" has no session/library ownership check via model/access.ts (or allowlist entry in scripts/guardrails.mjs).`,
        );
      }
    }
  }
}

function checkDesignTokens(files) {
  const uiFiles = files.filter(
    (file) =>
      (file.startsWith("apps/web/src/components/") ||
        file.startsWith("apps/web/src/features/") ||
        file.startsWith("apps/web/src/routes/_app/")) &&
      /\.(tsx|ts|css)$/.test(file) &&
      !DESIGN_EXCLUDED_RE.test(file),
  );

  for (const file of uiFiles) {
    const lines = readFileSync(join(root, file), "utf8").split("\n");
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/mask-image|href="#|id="#/.test(line)) continue;
      for (const match of line.matchAll(COLOR_LITERAL_RE)) {
        fail(
          "design-tokens",
          `${file}:${i + 1}`,
          `Raw color literal "${match[0]}" in study screen. Use a semantic token from apps/web/src/styles/tokens.css (bg-bg, bg-surface, text-ink, text-muted, border-border, bg-accent).`,
        );
      }
      for (const match of line.matchAll(TAILWIND_PALETTE_RE)) {
        fail(
          "design-tokens",
          `${file}:${i + 1}`,
          `Default Tailwind palette class "${match[0]}" in study screen. Use a semantic Armin token from apps/web/src/styles/tokens.css instead.`,
        );
      }
      for (const match of line.matchAll(GRADIENT_RE)) {
        fail(
          "design-tokens",
          `${file}:${i + 1}`,
          `Decorative gradient "${match[0]}" in study screen. Keep study surfaces flat using bg-bg, bg-surface, or bg-bg-2.`,
        );
      }
      if (file !== "apps/web/src/components/ui/sidebar.tsx") {
        for (const match of line.matchAll(NON_SEMANTIC_SHADOW_RE)) {
          fail(
            "design-tokens",
            `${file}:${i + 1}`,
            `Non-semantic shadow "${match[0]}" in study screen. Use shadow-overlay for floating panels or shadow-none.`,
          );
        }
      }
    }
  }
}

function checkAgentsFiles() {
  const agentsFiles = [
    "AGENTS.md",
    "apps/web/AGENTS.md",
    "apps/mobile/AGENTS.md",
    "packages/backend/AGENTS.md",
    "packages/core/AGENTS.md",
  ];

  for (const file of agentsFiles) {
    const full = join(root, file);
    if (!existsSync(full)) {
      fail("agents-md", file, "Missing required AGENTS.md file.");
      continue;
    }
    const text = readFileSync(full, "utf8");
    const size = Buffer.byteLength(text, "utf8");
    if (size > MAX_AGENTS_MD_BYTES) {
      fail(
        "agents-md",
        file,
        `${size} bytes exceeds the ${MAX_AGENTS_MD_BYTES}-byte budget. Move reference details to README.md or docs/.`,
      );
    }
    const lineRef = /`?[A-Za-z0-9_./-]+\.(?:ts|tsx|js|mjs|css|mdx):\d+`?/.exec(text);
    if (lineRef) {
      fail(
        "agents-md",
        file,
        `Avoid brittle file:line reference "${lineRef[0]}" in AGENTS.md; name the file or symbol instead.`,
      );
    }
  }
}

function checkMarkdownLinks(files) {
  const arminSkills = new Set([
    "writing-study-cards",
    "importing-anki-decks",
    "deploying-to-cloudflare",
    "setting-up-worktrees",
    "rmslop",
    "learn",
  ]);
  const markdownFiles = files.filter((file) => {
    if (file === "AGENTS.md" || file === "packages/core/CONTEXT.md") return true;
    if (/^(apps|packages)\/[^/]+\/AGENTS\.md$/.test(file)) return true;
    if (file.startsWith("apps/web/src/content/docs/") && file.endsWith(".mdx")) return true;
    const skillMatch = /^\.agents\/skills\/([^/]+)\/SKILL\.md$/.exec(file);
    return Boolean(skillMatch && arminSkills.has(skillMatch[1]));
  });

  const linkRe = /\[[^\]]+\]\(([^)]+)\)/g;
  for (const file of markdownFiles) {
    const full = join(root, file);
    const lines = readFileSync(full, "utf8").split("\n");
    let inFence = false;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        continue;
      }
      if (inFence) continue;
      for (const match of line.matchAll(linkRe)) {
        const rawTarget = match[1].trim().split(/\s+/)[0];
        if (
          !rawTarget ||
          rawTarget.startsWith("http://") ||
          rawTarget.startsWith("https://") ||
          rawTarget.startsWith("mailto:") ||
          rawTarget.startsWith("#") ||
          rawTarget.startsWith("/")
        ) {
          continue;
        }
        const relTarget = rawTarget.split("#")[0];
        if (!relTarget) continue;
        const resolved = resolve(dirname(full), relTarget);
        if (!resolved.startsWith(root) || !existsSync(resolved)) {
          fail("docs-links", `${file}:${i + 1}`, `Broken relative link "${rawTarget}".`);
        }
      }
    }
  }
}

function checkDocsAndMcpSync(files) {
  const mdxFiles = files.filter(
    (file) => file.startsWith("apps/web/src/content/docs/") && file.endsWith(".mdx"),
  );
  let totalBytes = 0;
  for (const file of mdxFiles) {
    totalBytes += readFileSync(join(root, file)).byteLength;
  }
  if (totalBytes > MAX_DOCS_BYTES) {
    fail(
      "docs-budget",
      "apps/web/src/content/docs",
      `Total docs size (${totalBytes} B) exceeds ${MAX_DOCS_BYTES} B limit for /docs/llms-full.txt.`,
    );
  }

  const mcpTools = [
    ...collectObjectStringValues(
      join(root, "packages/backend/convex/model/agentTools.ts"),
      "agentToolScopes",
    ).keys(),
    ...collectObjectStringValues(
      join(root, "packages/backend/convex/model/agentImportTools.ts"),
      "agentImportToolScopes",
    ).keys(),
  ];
  const mcpDocPath = "apps/web/src/content/docs/reference/mcp-server.mdx";
  const mcpDoc = readFileSync(join(root, mcpDocPath), "utf8");
  for (const tool of mcpTools) {
    if (!mcpDoc.includes(`\`${tool}\``)) {
      fail(
        "mcp-docs-sync",
        mcpDocPath,
        `MCP tool \`${tool}\` is registered in backend but missing from ${mcpDocPath}.`,
      );
    }
  }
}

function checkSurfaceIndex() {
  const expected = buildSurfaceIndex();
  const actual = existsSync(SURFACE_INDEX_PATH) ? readFileSync(SURFACE_INDEX_PATH, "utf8") : "";
  if (actual !== expected) {
    fail(
      "surface-index",
      "docs/surface-index.md",
      "Out of date. Run `pnpm surface:index` to regenerate.",
    );
  }
}

function cssTokens(text) {
  return Object.fromEntries(
    [...text.matchAll(/--armin-([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]),
  );
}

function coreTokens(source, constant) {
  const body = new RegExp(`const ${constant}\\b[^{]*\\{([^}]*)\\}`).exec(source)?.[1] ?? "";
  return Object.fromEntries(
    [...body.matchAll(/"?([\w-]+)"?: "([^"]+)"/g)].map(([, name, value]) => [name, value]),
  );
}

function checkThemeTokenSync() {
  const source = readFileSync(join(root, "packages/core/src/themes.ts"), "utf8");
  const ratings = coreTokens(source, "ARMIN_RATING_TOKENS");
  const lightTokens = { ...coreTokens(source, "ARMIN_LIGHT_TOKENS"), ...ratings };
  const darkTokens = { ...coreTokens(source, "ARMIN_DARK_TOKENS"), ...ratings };
  const webPath = "apps/web/src/styles/app-theme.css";
  const mobilePath = "apps/mobile/styles/theme.css";
  const [light = "", dark = "", shared = ""] =
    readFileSync(join(root, webPath), "utf8").match(/\{[^}]*\}/g) ?? [];
  const web = { light: cssTokens(light + shared), dark: cssTokens(dark + shared) };
  const mobile = cssTokens(readFileSync(join(root, mobilePath), "utf8"));
  const expect = (file, name, actual, expected) => {
    if (actual === expected) return;
    fail(
      "theme-tokens",
      file,
      `--armin-${name} is ${actual ?? "missing"}, but packages/core/src/themes.ts says ${expected}.`,
    );
  };

  for (const name of Object.keys(lightTokens)) {
    const lightValue = lightTokens[name];
    const darkValue = darkTokens[name];
    expect(webPath, name, web.light[name], lightValue);
    expect(webPath, name, web.dark[name], darkValue);
    const outline = name === "shadow-overlay";
    const mobileName = outline ? "outline" : name;
    const [day, night] = [lightValue, darkValue].map((value) =>
      outline ? value.split(" ").at(-1) : value,
    );
    expect(
      mobilePath,
      mobileName,
      mobile[mobileName],
      day === night ? day : `light-dark(${day}, ${night})`,
    );
  }
}

const updateExceptions = process.argv.includes("--update-exceptions");
const files = trackedFiles();

checkFileSizes(files, updateExceptions);
checkFolderBreadth(files);
checkCssAndShellComments(files);
checkBackendAuthz();
checkDesignTokens(files);
checkThemeTokenSync();
checkAgentsFiles();
checkMarkdownLinks(files);
checkDocsAndMcpSync(files);
checkSurfaceIndex();

if (violations.length) {
  for (const line of violations) console.error(line);
  console.error(`\nGuardrails failed with ${violations.length} issue(s).`);
  process.exit(1);
}

console.log(`Guardrails passed (${files.length} tracked files checked).`);
