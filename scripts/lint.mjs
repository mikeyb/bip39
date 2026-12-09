#!/usr/bin/env node
import { execSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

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

console.log(`lint OK (${scriptFiles.length} scripts, tsconfig.lint.json)`);