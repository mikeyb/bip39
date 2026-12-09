#!/usr/bin/env node
/**
 * Browserify + uglify bundle for legacy `libs` global (deterministic post-patch).
 * Depends on `libs/combined/node_modules` populated by root `postinstall` (`npm ci --prefix libs/combined`).
 */
import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const combinedDir = path.join(repoRoot, "libs", "combined");
const outfile = path.join(repoRoot, "src", "js", "bip39-libs.js");
const patchScript = path.join(repoRoot, "scripts", "patch-bip39-libs.mjs");
const combinedBin = path.join(combinedDir, "node_modules", ".bin");

const env = {
  ...process.env,
  SOURCE_DATE_EPOCH: process.env.SOURCE_DATE_EPOCH ?? "0",
  PATH: `${combinedBin}${path.delimiter}${process.env.PATH ?? ""}`,
};

const cmd = `browserify index.js --standalone libs | uglifyjs -c | node "${patchScript}" > "${outfile}"`;
execSync(cmd, { cwd: combinedDir, shell: true, stdio: "inherit", env });