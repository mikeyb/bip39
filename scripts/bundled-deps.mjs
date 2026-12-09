#!/usr/bin/env node
/**
 * Canonical list of npm packages bundled into bip39-standalone.html.
 * Derived from esbuild metafiles (root lockfile) and production deps of libs/combined.
 */
import * as esbuild from "esbuild";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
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

function walkNpmLs(dep, names) {
  if (!dep?.dependencies) return;
  for (const [n, info] of Object.entries(dep.dependencies)) {
    names.add(n);
    walkNpmLs(info, names);
  }
}

function combinedProductionNames() {
  const result = spawnSync("npm", ["ls", "--all", "--omit=dev", "--json"], {
    cwd: path.join(repoRoot, "libs/combined"),
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(`npm ls in libs/combined failed: ${result.stderr || result.stdout}`);
  }
  const names = new Set();
  walkNpmLs(JSON.parse(result.stdout), names);
  return names;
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

function resolveVersion(name, source) {
  if (name === "bitcoinjs-lib" && source === "combined") {
    return BITCOINJS_LIB_COMMIT;
  }
  const lockPath =
    source === "combined"
      ? path.join(repoRoot, "libs/combined/package-lock.json")
      : path.join(repoRoot, "package-lock.json");
  return versionFromLock(lockPath, name);
}

function npmRootFor(name, source) {
  const base =
    source === "combined"
      ? path.join(repoRoot, "libs/combined/node_modules")
      : path.join(repoRoot, "node_modules");
  if (name.startsWith("@")) {
    const [scope, pkg] = name.split("/");
    return path.join(base, scope, pkg);
  }
  return path.join(base, name);
}

/**
 * @returns {Array<{ id: string, name: string, version: string, npmDir: string }>}
 */
export async function listBundledDependencies() {
  const [esbuildNames, combinedNames] = await Promise.all([
    esbuildPackageNames(),
    Promise.resolve(combinedProductionNames()),
  ]);

  /** @type {Map<string, { id: string, name: string, version: string, npmDir: string }>} */
  const byId = new Map();

  for (const name of esbuildNames) {
    const version = resolveVersion(name, "root");
    const id = `${name}@${version}`;
    byId.set(id, {
      id,
      name,
      version,
      npmDir: npmRootFor(name, "root"),
    });
  }

  for (const name of combinedNames) {
    const version = resolveVersion(name, "combined");
    const id = `${name}@${version}`;
    if (!byId.has(id)) {
      byId.set(id, {
        id,
        name,
        version,
        npmDir: npmRootFor(name, "combined"),
      });
    }
  }

  return [...byId.values()].sort(
    (a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version),
  );
}

export { BITCOINJS_LIB_COMMIT };