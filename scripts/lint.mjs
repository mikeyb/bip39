#!/usr/bin/env node
import { execSync } from "node:child_process";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ACTION_SHA_RE = /^[0-9a-f]{40}$/;

function lintWorkflowActionPins() {
  const workflowDir = path.join(repoRoot, ".github/workflows");
  let fileCount = 0;
  for (const name of readdirSync(workflowDir)) {
    if (!name.endsWith(".yml") && !name.endsWith(".yaml")) continue;
    fileCount += 1;
    const content = readFileSync(path.join(workflowDir, name), "utf8");
    for (const line of content.split("\n")) {
      const match = line.match(/^\s*uses:\s*([^#\s]+)/);
      if (!match) continue;
      const ref = match[1];
      const at = ref.lastIndexOf("@");
      if (at === -1) {
        console.error(`${name}: action ref must be pinned: ${ref}`);
        process.exit(1);
      }
      const sha = ref.slice(at + 1);
      if (!ACTION_SHA_RE.test(sha)) {
        console.error(`${name}: uses ${ref} (expected 40-char commit SHA)`);
        process.exit(1);
      }
    }
  }
  return fileCount;
}

function walkMjs(dir, out) {
  for (const entry of readdirSync(dir)) {
    const abs = path.join(dir, entry);
    const st = statSync(abs);
    if (st.isDirectory()) {
      walkMjs(abs, out);
    } else if (entry.endsWith(".mjs")) {
      out.push(abs);
    }
  }
}

const scriptFiles = [];
walkMjs(path.join(repoRoot, "scripts"), scriptFiles);

for (const file of scriptFiles) {
  execSync(`node --check ${JSON.stringify(file)}`, { stdio: "inherit" });
}

execSync("npx tsc -p tsconfig.lint.json --noEmit", { cwd: repoRoot, stdio: "inherit" });

const workflowFileCount = lintWorkflowActionPins();

execSync("node scripts/check-third-party-licenses.mjs", { cwd: repoRoot, stdio: "inherit" });

console.log(
  `lint OK (${scriptFiles.length} scripts, tsconfig.lint.json, ${workflowFileCount} workflow files, third-party licenses)`,
);