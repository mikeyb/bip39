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

if (content.includes("(No LICENSE file in package tree")) {
  console.error("THIRD-PARTY-LICENSES contains placeholder license text; regenerate it.");
  process.exit(1);
}

if (missing.length > 0) {
  console.error("THIRD-PARTY-LICENSES is missing entries for bundled packages:");
  for (const id of missing) console.error(`  - ${id}`);
  console.error(`Run: node scripts/generate-third-party-licenses.mjs`);
  process.exit(1);
}

const expectedHeadings = new Set(deps.map((dep) => `${dep.name} ${dep.version}`));
const HEADING_RE =
  /^## (@?[^\s]+(?:\/[^\s]+)?)\s+(\d+\.\d+\.\d+(?:[+-][\w.]*)?|[0-9a-f]{40})$/gm;
const extraHeadings = [];
for (const match of content.matchAll(HEADING_RE)) {
  const heading = `${match[1]} ${match[2]}`;
  if (!expectedHeadings.has(heading)) {
    extraHeadings.push(heading);
  }
}

if (extraHeadings.length > 0) {
  console.error("THIRD-PARTY-LICENSES lists packages not bundled in the standalone build:");
  for (const heading of extraHeadings) console.error(`  - ${heading}`);
  process.exit(1);
}

const listedCount = [...content.matchAll(HEADING_RE)].length;
if (listedCount !== deps.length) {
  console.error(
    `THIRD-PARTY-LICENSES has ${listedCount} package headings, expected ${deps.length}`,
  );
  process.exit(1);
}

console.log(`third-party licenses OK (${deps.length} bundled packages)`);