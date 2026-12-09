#!/usr/bin/env node
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { listBundledDependencies } from "./bundled-deps.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const licensesPath = path.join(repoRoot, "THIRD-PARTY-LICENSES");

const deps = await listBundledDependencies();
const content = readFileSync(licensesPath, "utf8");

const missing = [];
for (const dep of deps) {
  const heading = `## ${dep.name} ${dep.version}`;
  if (!content.includes(heading)) {
    missing.push(dep.id);
  }
}

if (missing.length > 0) {
  console.error("THIRD-PARTY-LICENSES is missing entries for bundled packages:");
  for (const id of missing) console.error(`  - ${id}`);
  console.error(`Run: node scripts/generate-third-party-licenses.mjs`);
  process.exit(1);
}

console.log(`third-party licenses OK (${deps.length} bundled packages)`);