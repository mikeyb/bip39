#!/usr/bin/env node
/**
 * Browserify + uglify bundle for legacy `libs` global (deterministic post-patch).
 */
import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const combinedDir = path.join(repoRoot, "libs", "combined");

const env = {
  ...process.env,
  SOURCE_DATE_EPOCH: process.env.SOURCE_DATE_EPOCH ?? "0",
};

execSync("npm ci", { cwd: combinedDir, stdio: "inherit", env });
execSync("npm run build", { cwd: combinedDir, stdio: "inherit", env });