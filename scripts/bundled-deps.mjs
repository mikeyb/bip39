#!/usr/bin/env node
/**
 * Canonical list of npm packages bundled into bip39-standalone.html.
 * - Esbuild bundles: metafile inputs under root node_modules/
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

function versionFromLock(lockPath, name) {
  const lock = JSON.parse(readFileSync(lockPath, "utf8"));
  const key = `node_modules/${name}`;
  const entry = lock.packages?.[key];
  if (!entry?.version) {
    throw new Error(`No version for ${name} in ${lockPath}`);
  }
  return entry.version;
}

function packageNameFromNodeModulesTail(tail) {
  const segments = tail.split("/");
  if (segments[0].startsWith("@")) {
    return `${segments[0]}/${segments[1]}`;
  }
  return segments[0];
}

/** Deepest npm package name referenced by an absolute file path. */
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

async function esbuildPackageNames() {
  const names = new Set();
  for (const entry of ESBUILD_ENTRIES) {
    const build = await esbuild.build({
      entryPoints: [path.join(repoRoot, entry)],
      bundle: true,
      write: false,
      metafile: true,
      platform: "browser",
    });
    for (const inp of Object.keys(build.metafile.inputs)) {
      const match = inp.match(/node_modules\/((?:@[^/]+\/[^/]+)|[^/]+)\//);
      if (match) names.add(match[1]);
    }
  }
  return names;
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

  /** @type {Map<string, { name: string, version: string, npmDir: string }>} */
  const byId = new Map();

  for (const line of result.stdout.split("\n")) {
    const filePath = line.trim();
    if (!filePath) continue;
    const name = packageNameFromBundledFilePath(filePath);
    if (!name) continue;
    const root = packageRootFromBundledFilePath(filePath, name);
    const packageJsonPath = root ? path.join(root, "package.json") : "";
    if (!root || !existsSync(packageJsonPath)) continue;
    const pj = JSON.parse(readFileSync(packageJsonPath, "utf8"));
    let version = pj.version;
    if (name === "bitcoinjs-lib") {
      version = BITCOINJS_LIB_COMMIT;
    }
    const id = `${name}@${version}`;
    if (!byId.has(id)) {
      byId.set(id, { name, version, npmDir: root });
    }
  }

  return [...byId.values()];
}

function resolveEsbuildVersion(name) {
  return versionFromLock(path.join(repoRoot, "package-lock.json"), name);
}

function npmRootForEsbuild(name) {
  const base = path.join(repoRoot, "node_modules");
  if (name.startsWith("@")) {
    const [scope, pkg] = name.split("/");
    return path.join(base, scope, pkg);
  }
  return path.join(base, name);
}

function entryFromBrowserify(pkg) {
  const id = `${pkg.name}@${pkg.version}`;
  return { id, name: pkg.name, version: pkg.version, npmDir: pkg.npmDir };
}

function entryFromEsbuild(name) {
  const version = resolveEsbuildVersion(name);
  const id = `${name}@${version}`;
  return {
    id,
    name,
    version,
    npmDir: npmRootForEsbuild(name),
  };
}

/**
 * @returns {Array<{ id: string, name: string, version: string, npmDir: string }>}
 */
export async function listBundledDependencies() {
  const [esbuildNames, browserifyPkgs] = await Promise.all([
    esbuildPackageNames(),
    Promise.resolve(browserifyBundledPackages()),
  ]);

  /** @type {Map<string, { id: string, name: string, version: string, npmDir: string }>} */
  const byId = new Map();

  for (const pkg of browserifyPkgs) {
    const entry = entryFromBrowserify(pkg);
    byId.set(entry.id, entry);
  }

  for (const name of esbuildNames) {
    const entry = entryFromEsbuild(name);
    if (!byId.has(entry.id)) {
      byId.set(entry.id, entry);
    }
  }

  return [...byId.values()].sort(
    (a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version),
  );
}

export { BITCOINJS_LIB_COMMIT };