import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");

const changedOutput = execFileSync("git", ["status", "--porcelain", "-uall"], {
  cwd: root,
  encoding: "utf8",
});

const changedFiles = changedOutput
  .split("\n")
  .filter(Boolean)
  .map((line) =>
    line
      .slice(3)
      .replace(/^.* -> /, "")
      .trim(),
  )
  .filter((file) => /\.(ts|tsx|js|mjs|cjs|css|json)$/.test(file))
  .filter((file) => !file.startsWith("apps/docs/") && !file.startsWith("apps/mobile/.expo/"))
  .filter((file) => existsSync(join(root, file)));

if (changedFiles.length > 0) {
  execFileSync("vp", ["check", ...changedFiles], { cwd: root, stdio: "inherit" });
} else {
  console.log("No changed source files to check with vp.");
}

execFileSync("node", ["scripts/guardrails.mjs"], { cwd: root, stdio: "inherit" });
