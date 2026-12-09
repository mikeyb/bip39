import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, test } from "vitest";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const libsOut = path.join(repoRoot, "src/js/bip39-libs.js");
const combinedNodeModules = path.join(repoRoot, "libs/combined/node_modules");
const hiddenModules = path.join(repoRoot, "libs/combined/.node_modules.hidden-test");

function runLibsBuild(env?: NodeJS.ProcessEnv) {
  return spawnSync(process.execPath, [path.join(repoRoot, "scripts/build-bip39-libs.mjs")], {
    cwd: repoRoot,
    env: { ...process.env, ...env },
    encoding: "utf8",
  });
}

afterEach(() => {
  if (existsSync(hiddenModules)) {
    if (existsSync(combinedNodeModules)) {
      rmSync(combinedNodeModules, { recursive: true, force: true });
    }
    renameSync(hiddenModules, combinedNodeModules);
  }
});

describe("build-bip39-libs.mjs", () => {
  test("fails when toolchain is missing and does not truncate existing output", () => {
    const sentinel = `/* sentinel-${Date.now()} */`;
    writeFileSync(libsOut, sentinel, "utf8");
    const beforeSize = statSync(libsOut).size;

    expect(existsSync(combinedNodeModules)).toBe(true);
    renameSync(combinedNodeModules, hiddenModules);

    const result = runLibsBuild();
    expect(result.status).not.toBe(0);

    expect(statSync(libsOut).size).toBe(beforeSize);
    expect(readFileSync(libsOut, "utf8")).toBe(sentinel);
  });

  test("fails when a pipeline stage fails and leaves prior output unchanged", () => {
    const sentinel = `/* sentinel-pipe-${Date.now()} */`;
    writeFileSync(libsOut, sentinel, "utf8");
    const beforeSize = statSync(libsOut).size;

    const result = runLibsBuild({ BIP39_TEST_INJECT_FAIL: "browserify" });
    expect(result.status).not.toBe(0);

    expect(statSync(libsOut).size).toBe(beforeSize);
    expect(readFileSync(libsOut, "utf8")).toBe(sentinel);
  });
});