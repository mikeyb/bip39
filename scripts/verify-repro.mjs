#!/usr/bin/env node
/**
 * Two clean installs + builds must yield identical bip39-standalone.html sha256.
 */
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const standalone = path.join(repoRoot, "bip39-standalone.html");
const combinedNodeModules = path.join(repoRoot, "libs", "combined", "node_modules");

function sha256File(file) {
  const data = readFileSync(file);
  return createHash("sha256").update(data).digest("hex");
}

function clean() {
  rmSync(path.join(repoRoot, "node_modules"), { recursive: true, force: true });
  rmSync(combinedNodeModules, { recursive: true, force: true });
  rmSync(standalone, { force: true });
}

function buildOnce(label) {
  console.log(`\n=== ${label} ===`);
  clean();
  execSync("npm ci", { cwd: repoRoot, stdio: "inherit" });
  execSync("npm run build", {
    cwd: repoRoot,
    stdio: "inherit",
    env: { ...process.env, SOURCE_DATE_EPOCH: process.env.SOURCE_DATE_EPOCH ?? "0" },
  });
  const digest = sha256File(standalone);
  const bytes = readFileSync(standalone).length;
  console.log(`sha256=${digest} bytes=${bytes}`);
  return digest;
}

const first = buildOnce("build 1/2");
const second = buildOnce("build 2/2");

if (first !== second) {
  console.error(`REPRO FAIL: ${first} !== ${second}`);
  process.exit(1);
}

console.log(`\nREPRO OK: ${first}`);