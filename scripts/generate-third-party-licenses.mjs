#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { listBundledDependencies } from "./bundled-deps.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outPath = path.join(repoRoot, "THIRD-PARTY-LICENSES");
const supplementsPath = path.join(repoRoot, "scripts/third-party-license-supplements.json");

const LICENSE_FILES = [
  "LICENSE",
  "LICENSE.md",
  "LICENSE-MIT",
  "LICENSE.txt",
  "License.md",
  "license",
  "license.md",
];

const README_NAMES = ["README.md", "readme.md", "Readme.md"];

const supplements = JSON.parse(readFileSync(supplementsPath, "utf8"));

function readSpdx(packageDir) {
  const pj = JSON.parse(readFileSync(path.join(packageDir, "package.json"), "utf8"));
  if (typeof pj.license === "string") return pj.license;
  if (pj.license?.type) return pj.license.type;
  return "UNKNOWN";
}

function readMitFromReadme(packageDir) {
  const readmePath = README_NAMES.map((file) => path.join(packageDir, file)).find((p) =>
    existsSync(p),
  );
  if (!readmePath) return null;
  const readme = readFileSync(readmePath, "utf8");
  const licenseHeading = readme.search(/(?:^|\n)#+\s*License\s*\r?\n/i);
  if (licenseHeading === -1) return null;
  const afterHeading = readme
    .slice(licenseHeading)
    .replace(/^#+\s*License\s*\r?\n/i, "")
    .trimStart();
  const nextSection = afterHeading.search(/\n##\s+\S/);
  const section = (nextSection === -1 ? afterHeading : afterHeading.slice(0, nextSection)).trim();
  if (section.length > 0 && /permission is hereby granted/i.test(section)) {
    return section.replace(/^##\s*License\s*\r?\n/i, "").trim();
  }
  return null;
}

function readLicenseText(dep) {
  const { npmDir, id } = dep;
  const spdx = readSpdx(npmDir);

  for (const file of LICENSE_FILES) {
    const p = path.join(npmDir, file);
    if (existsSync(p)) {
      return { spdx, text: readFileSync(p, "utf8").trimEnd() };
    }
  }

  const readmeMit = readMitFromReadme(npmDir);
  if (readmeMit) {
    return { spdx, text: readmeMit };
  }

  if (supplements[id]) {
    return { spdx, text: supplements[id] };
  }

  throw new Error(
    `No license text for ${id} (add LICENSE/README MIT section or entry in scripts/third-party-license-supplements.json)`,
  );
}

const deps = await listBundledDependencies();

let body = `# Third-party licenses

Packages bundled into \`bip39-standalone.html\`. The set is derived from esbuild
bundle metafiles (mnemonic/BIP32/BIP38/BIP85 chunks) and \`browserify --list\` for
the legacy \`libs\` bundle in \`libs/combined\`, with exact versions taken from each
resolved \`package.json\` on those module paths.
\`bitcoinjs-lib\` is pinned to git commit \`ac212f04e81313ddfda7ed28856ac6c7dfbe6f75\`
(\`github:iancoleman/bitcoinjs-lib#ac212f04e81313ddfda7ed28856ac6c7dfbe6f75\`).

Regenerate this file after dependency changes:

\`\`\`bash
node scripts/generate-third-party-licenses.mjs
\`\`\`

`;

for (const dep of deps) {
  const { spdx, text } = readLicenseText(dep);
  body += `---\n\n## ${dep.name} ${dep.version}\n\nLicense: ${spdx}\n\n${text}\n\n`;
}

writeFileSync(outPath, body, "utf8");
console.log(`wrote ${outPath} (${deps.length} packages)`);