#!/usr/bin/env node
/**
 * Canonical list of npm packages bundled into bip39-standalone.html.
 * - Esbuild bundles: metafile inputs (deepest node_modules/<pkg> per file path)
 * - Legacy libs global: browserify --list on libs/combined (actual module graph)
 */
import * as esbuild from "esbuild";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const combinedDir = path.join(repoRoot, "libs/combined");
const BITCOINJS_LIB_COMMIT = "ac212f04e81313ddfda7ed28856ac6c7dfbe6f75";

const ESBUILD_ENTRIES = [
  "src/mnemonic/bip39-app.mjs",
  "src/mnemonic/bip32-app.mjs",
  "src/mnemonic/bip38-bip85-app.mjs",
];

function packageNameFromNodeModulesTail(tail) {
  const segments = tail.split("/");
  if (segments[0].startsWith("@")) {
    return `${segments[0]}/${segments[1]}`;
  }
  return segments[0];
}

/** Deepest npm package name referenced by a file path. */
export function packageNameFromBundledFilePath(filePath) {
  const marker = "node_modules/";
  let idx = filePath.indexOf(marker);
  if (idx === -1) return null;
  let tailStart = idx + marker.length;
  while (true) {
    const next = filePath.indexOf(marker, tailStart);
    if (next === -1) break;
    tailStart = next + marker.length;
  }
  return packageNameFromNodeModulesTail(filePath.slice(tailStart));
}

/** Root directory of the deepest node_modules/<name> on this path. */
export function packageRootFromBundledFilePath(filePath, name) {
  const marker = `node_modules/${name}`;
  let idx = filePath.indexOf(marker);
  if (idx === -1) return null;
  let best = path.join(filePath.slice(0, idx), marker);
  while (true) {
    const next = filePath.indexOf(marker, idx + marker.length);
    if (next === -1) break;
    best = path.join(filePath.slice(0, next), marker);
    idx = next;
  }
  return best;
}

function resolveAbsoluteBundledPath(filePath, rootDir) {
  return path.isAbsolute(filePath) ? filePath : path.join(rootDir, filePath);
}

/**
 * Resolve one bundled module path to name, version, and package root.
 * @param {string} filePath absolute or root-relative path containing node_modules/
 * @param {string} rootDir repository root for relative paths
 * @param {{ bitcoinjsCommit?: string }} [options]
 */
export function packageEntryFromBundledFilePath(filePath, rootDir = repoRoot, options = {}) {
  const absPath = resolveAbsoluteBundledPath(filePath, rootDir);
  const name = packageNameFromBundledFilePath(absPath);
  if (!name) return null;
  const npmDir = packageRootFromBundledFilePath(absPath, name);
  if (!npmDir) return null;
  const packageJsonPath = path.join(npmDir, "package.json");
  if (!existsSync(packageJsonPath)) return null;
  const pj = JSON.parse(readFileSync(packageJsonPath, "utf8"));
  let version = pj.version;
  if (name === "bitcoinjs-lib" && options.bitcoinjsCommit) {
    version = options.bitcoinjsCommit;
  }
  const id = `${name}@${version}`;
  return { id, name, version, npmDir };
}

function collectEntriesFromFilePaths(filePaths, rootDir, options = {}) {
  /** @type {Map<string, { id: string, name: string, version: string, npmDir: string }>} */
  const byId = new Map();
  for (const filePath of filePaths) {
    const entry = packageEntryFromBundledFilePath(filePath, rootDir, options);
    if (!entry) continue;
    if (!byId.has(entry.id)) {
      byId.set(entry.id, entry);
    }
  }
  return [...byId.values()];
}

async function esbuildBundledPackages() {
  const filePaths = [];
  for (const entry of ESBUILD_ENTRIES) {
    const build = await esbuild.build({
      entryPoints: [path.join(repoRoot, entry)],
      bundle: true,
      write: false,
      metafile: true,
      platform: "browser",
    });
    for (const inp of Object.keys(build.metafile.inputs)) {
      if (inp.includes("node_modules/")) {
        filePaths.push(inp);
      }
    }
  }
  return collectEntriesFromFilePaths(filePaths, repoRoot);
}

function browserifyBundledPackages() {
  const browserifyBin = path.join(combinedDir, "node_modules", ".bin", "browserify");
  if (!existsSync(browserifyBin)) {
    throw new Error("browserify not found under libs/combined (run npm ci at repo root)");
  }
  const result = spawnSync(browserifyBin, ["index.js", "--standalone", "libs", "--list"], {
    cwd: combinedDir,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(`browserify --list failed: ${result.stderr || result.stdout}`);
  }

  const lines = result.stdout
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return collectEntriesFromFilePaths(lines, combinedDir, {
    bitcoinjsCommit: BITCOINJS_LIB_COMMIT,
  });
}

function entryFromBrowserify(pkg) {
  const id = `${pkg.name}@${pkg.version}`;
  return { id, name: pkg.name, version: pkg.version, npmDir: pkg.npmDir };
}

/**
 * @returns {Array<{ id: string, name: string, version: string, npmDir: string }>}
 */
export async function listBundledDependencies() {
  const [esbuildPkgs, browserifyPkgs] = await Promise.all([
    esbuildBundledPackages(),
    Promise.resolve(browserifyBundledPackages()),
  ]);

  /** @type {Map<string, { id: string, name: string, version: string, npmDir: string }>} */
  const byId = new Map();

  for (const pkg of browserifyPkgs) {
    const entry = entryFromBrowserify(pkg);
    byId.set(entry.id, entry);
  }

  for (const pkg of esbuildPkgs) {
    if (!byId.has(pkg.id)) {
      byId.set(pkg.id, pkg);
    }
  }

  return [...byId.values()].sort(
    (a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version),
  );
}

export { BITCOINJS_LIB_COMMIT };