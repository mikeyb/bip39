#!/usr/bin/env node
/**
 * Two clean installs + builds must yield identical bip39-standalone.html sha256.
 * Each build runs with npm_config_offline=true (no network after npm ci).
 */
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const standalone = path.join(repoRoot, "bip39-standalone.html");
const EXPECTED_SHA256 =
  "a88bd9e614a1763ca9ee2cc840cd09e5a9541f4acd9b4d7a1f95bde46f108311";

function sha256File(file) {
  const data = readFileSync(file);
  return createHash("sha256").update(data).digest("hex");
}

function clean() {
  rmSync(path.join(repoRoot, "node_modules"), { recursive: true, force: true });
  rmSync(standalone, { force: true });
}

const offlineEnv = {
  ...process.env,
  SOURCE_DATE_EPOCH: process.env.SOURCE_DATE_EPOCH ?? "0",
  npm_config_offline: "true",
};

function buildOnce(label) {
  console.log(`\n=== ${label} ===`);
  clean();
  console.log("npm ci (npm_config_offline=true, includes libs/combined via postinstall)");
  execSync("npm ci", { cwd: repoRoot, stdio: "inherit", env: offlineEnv });
  console.log("npm run build (npm_config_offline=true)");
  execSync("npm run build", { cwd: repoRoot, stdio: "inherit", env: offlineEnv });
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

if (first !== EXPECTED_SHA256) {
  console.error(`BYTE IDENTITY FAIL: ${first} !== ${EXPECTED_SHA256}`);
  process.exit(1);
}

function isTracked(relPath) {
  try {
    execSync(`git ls-files --error-unmatch -- ${relPath}`, {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return true;
  } catch {
    return false;
  }
}

function parseSha256SumFile(contents) {
  const line = contents
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l.length > 0);
  if (!line) {
    return null;
  }
  const match = line.match(/^([0-9a-f]{64})\s+/i);
  return match ? match[1].toLowerCase() : null;
}

function assertMatchesCommittedStandalone(digest) {
  const trackedHtml = ["bip39-standalone.html", "dist/bip39-standalone.html"].filter(isTracked);
  for (const rel of trackedHtml) {
    const committedDigest = sha256File(path.join(repoRoot, rel));
    if (committedDigest !== digest) {
      console.error(`COMMITTED STANDALONE FAIL: ${rel} is ${committedDigest}, built ${digest}`);
      process.exit(1);
    }
    console.log(`committed ${rel} matches built standalone`);
    return;
  }

  const sha256Sidecars = ["bip39-standalone.html.sha256", "dist/bip39-standalone.html.sha256"].filter(
    isTracked,
  );
  for (const rel of sha256Sidecars) {
    const abs = path.join(repoRoot, rel);
    const expected = parseSha256SumFile(readFileSync(abs, "utf8"));
    if (!expected) {
      console.error(`COMMITTED STANDALONE FAIL: could not parse ${rel}`);
      process.exit(1);
    }
    if (expected !== digest) {
      console.error(`COMMITTED STANDALONE FAIL: ${rel} expects ${expected}, built ${digest}`);
      process.exit(1);
    }
    console.log(`committed checksum ${rel} matches built standalone`);
    return;
  }

  if (existsSync(standalone)) {
    console.log("no committed standalone or checksum file tracked; skipping committed-byte check");
  }
}

assertMatchesCommittedStandalone(first);

console.log(`\nREPRO OK (offline builds): ${first}`);