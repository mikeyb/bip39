#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { listBundledDependencies } from "./bundled-deps.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outPath = path.join(repoRoot, "THIRD-PARTY-LICENSES");

const LICENSE_FILES = [
  "LICENSE",
  "LICENSE.md",
  "LICENSE-MIT",
  "LICENSE.txt",
  "License.md",
  "license",
];

function readSpdx(packageDir) {
  const pj = JSON.parse(readFileSync(path.join(packageDir, "package.json"), "utf8"));
  if (typeof pj.license === "string") return pj.license;
  if (pj.license?.type) return pj.license.type;
  return "UNKNOWN";
}

function readLicenseText(packageDir, spdx) {
  for (const file of LICENSE_FILES) {
    const p = path.join(packageDir, file);
    if (existsSync(p)) {
      return readFileSync(p, "utf8").trimEnd();
    }
  }
  return `(No LICENSE file in package tree; see package.json. SPDX: ${spdx})`;
}

const deps = await listBundledDependencies();

let body = `# Third-party licenses

Packages bundled into \`bip39-standalone.html\`. Names and versions match
\`package-lock.json\` at the repository root and \`libs/combined/package-lock.json\`.
\`bitcoinjs-lib\` is pinned to git commit \`ac212f04e81313ddfda7ed28856ac6c7dfbe6f75\`
(\`github:iancoleman/bitcoinjs-lib#ac212f04e81313ddfda7ed28856ac6c7dfbe6f75\`).

Regenerate this file after dependency changes:

\`\`\`bash
node scripts/generate-third-party-licenses.mjs
\`\`\`

`;

for (const dep of deps) {
  const spdx = readSpdx(dep.npmDir);
  const licenseText = readLicenseText(dep.npmDir, spdx);
  body += `---\n\n## ${dep.name} ${dep.version}\n\nLicense: ${spdx}\n\n${licenseText}\n\n`;
}

writeFileSync(outPath, body, "utf8");
console.log(`wrote ${outPath} (${deps.length} packages)`);