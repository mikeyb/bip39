#!/usr/bin/env node
/**
 * Enforce sha256 pins for test/fixtures/*parity*.json and block unlabeled changes.
 */
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lockRel = ".github/parity-fixtures.lock.json";
const lockPath = path.join(repoRoot, lockRel);
const allowlistPath = path.join(repoRoot, ".github/parity-fixture-allowlist.txt");
const parityGlob = "test/fixtures/*parity*.json";

function sha256File(filePath) {
  return createHash("sha256").update(readFileSync(filePath)).digest("hex");
}

function loadLock() {
  const lock = JSON.parse(readFileSync(lockPath, "utf8"));
  if (!lock.files || typeof lock.files !== "object") {
    throw new Error("parity-fixtures.lock.json: missing files map");
  }
  return lock;
}

function verifyLockDigests(lock) {
  for (const [rel, expected] of Object.entries(lock.files)) {
    const abs = path.join(repoRoot, rel);
    if (!existsSync(abs)) {
      console.error(`PARITY LOCK: missing file ${rel}`);
      process.exit(1);
    }
    const actual = sha256File(abs);
    if (actual !== expected) {
      console.error(`PARITY LOCK: ${rel}\n  expected ${expected}\n  actual   ${actual}`);
      process.exit(1);
    }
  }
  console.log(`parity lock OK (${Object.keys(lock.files).length} files)`);
}

function loadAllowlist() {
  if (!existsSync(allowlistPath)) {
    return new Set();
  }
  const paths = new Set();
  for (const line of readFileSync(allowlistPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    paths.add(trimmed.replace(/^\.\//, ""));
  }
  return paths;
}

function git(args) {
  return execSync(`git ${args}`, { cwd: repoRoot, encoding: "utf8" }).trim();
}

function changedParityFiles(base, head) {
  const out = git(`diff --name-only ${base} ${head} -- '${parityGlob}'`);
  if (!out) {
    return [];
  }
  return out.split("\n").filter(Boolean);
}

function resolveDiffRange() {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (eventPath && existsSync(eventPath)) {
    const event = JSON.parse(readFileSync(eventPath, "utf8"));
    if (event.pull_request) {
      const base = event.pull_request.base.sha;
      const head = event.pull_request.head.sha;
      return { base, head, isPullRequest: true, labels: event.pull_request.labels?.map((l) => l.name) ?? [] };
    }
    if (event.before && event.after && event.before !== "0000000000000000000000000000000000000000") {
      return { base: event.before, head: event.after, isPullRequest: false, labels: [] };
    }
  }

  const baseRef = process.env.PARITY_DIFF_BASE;
  const headRef = process.env.PARITY_DIFF_HEAD ?? "HEAD";
  if (baseRef) {
    return { base: baseRef, head: headRef, isPullRequest: false, labels: [] };
  }

  try {
    git("rev-parse HEAD^");
  } catch {
    return { base: "HEAD", head: "HEAD", isPullRequest: false, labels: [] };
  }
  return { base: "HEAD^", head: "HEAD", isPullRequest: false, labels: [] };
}

function prHasRequiredLabel(labels, required) {
  return labels.includes(required);
}

const lock = loadLock();
verifyLockDigests(lock);

const allowlist = loadAllowlist();
const { base, head, isPullRequest, labels } = resolveDiffRange();
const changed = changedParityFiles(base, head);

if (changed.length === 0) {
  console.log(`parity policy OK (no ${parityGlob} changes ${base}..${head})`);
  process.exit(0);
}

const notAllowlisted = changed.filter((p) => !allowlist.has(p));
if (notAllowlisted.length === 0) {
  console.log(`parity policy OK (changes only on allowlisted paths): ${changed.join(", ")}`);
  process.exit(0);
}

const requiredLabel = lock.requiredPullRequestLabel ?? "parity-fixture-update";
if (isPullRequest && prHasRequiredLabel(labels, requiredLabel)) {
  const lockChanged = Boolean(git(`diff --name-only ${base} ${head} -- ${lockRel}`));
  if (!lockChanged) {
    console.error(
      `PARITY POLICY: label ${requiredLabel} present but ${lockRel} was not updated`,
    );
    process.exit(1);
  }
  verifyLockDigests(lock);
  console.log(
    `parity policy OK (${requiredLabel} label; lock + fixtures updated): ${notAllowlisted.join(", ")}`,
  );
  process.exit(0);
}

console.error(
  `PARITY POLICY: ${parityGlob} changed without ${requiredLabel} label or allowlist entry:\n` +
    `  ${notAllowlisted.join("\n  ")}\n` +
    `Add label "${requiredLabel}" and update ${lockRel}, or list path in .github/parity-fixture-allowlist.txt`,
);
process.exit(1);