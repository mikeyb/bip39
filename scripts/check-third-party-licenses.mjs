#!/usr/bin/env node
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { listBundledDependencies } from "./bundled-deps.mjs";

const HEADING_RE =
  /^## (@?[^\s]+(?:\/[^\s]+)?)\s+(\d+\.\d+\.\d+(?:[+-][\w.]*)?|[0-9a-f]{40})$/gm;

/**
 * @param {string} content
 * @param {Array<{ id: string, name: string, version: string }>} deps
 */
export function validateThirdPartyLicenses(content, deps) {
  const errors = [];

  if (content.includes("(No LICENSE file in package tree")) {
    errors.push("THIRD-PARTY-LICENSES contains placeholder license text; regenerate it.");
  }

  const missing = [];
  for (const dep of deps) {
    const heading = `## ${dep.name} ${dep.version}`;
    if (!content.includes(heading)) {
      missing.push(dep.id);
    }
  }
  if (missing.length > 0) {
    errors.push(
      `THIRD-PARTY-LICENSES is missing entries for bundled packages: ${missing.join(", ")}`,
    );
  }

  const expectedHeadings = new Set(deps.map((dep) => `${dep.name} ${dep.version}`));
  const extraHeadings = [];
  for (const match of content.matchAll(HEADING_RE)) {
    const heading = `${match[1]} ${match[2]}`;
    if (!expectedHeadings.has(heading)) {
      extraHeadings.push(heading);
    }
  }
  if (extraHeadings.length > 0) {
    errors.push(
      `THIRD-PARTY-LICENSES lists packages not bundled in the standalone build: ${extraHeadings.join(", ")}`,
    );
  }

  const listedCount = [...content.matchAll(HEADING_RE)].length;
  if (listedCount !== deps.length) {
    errors.push(
      `THIRD-PARTY-LICENSES has ${listedCount} package headings, expected ${deps.length}`,
    );
  }

  return errors;
}

async function runCli() {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const licensesPath = path.join(repoRoot, "THIRD-PARTY-LICENSES");

  const deps = await listBundledDependencies();
  const content = readFileSync(licensesPath, "utf8");
  const errors = validateThirdPartyLicenses(content, deps);

  if (errors.length > 0) {
    for (const message of errors) console.error(message);
    console.error(`Run: node scripts/generate-third-party-licenses.mjs`);
    process.exit(1);
  }

  console.log(`third-party licenses OK (${deps.length} bundled packages)`);
}

const isCli = import.meta.url === pathToFileURL(process.argv[1] ?? "").href;
if (isCli) {
  await runCli();
}