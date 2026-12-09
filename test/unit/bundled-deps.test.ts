import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { validateThirdPartyLicenses } from "../../scripts/check-third-party-licenses.mjs";
import {
  listBundledDependencies,
  packageEntryFromBundledFilePath,
  packageNameFromBundledFilePath,
  packageRootFromBundledFilePath,
} from "../../scripts/bundled-deps.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const NESTED_NOBLE_HASHES = "node_modules/wif/node_modules/@noble/hashes/esm/sha256.js";

describe("bundled-deps.mjs", () => {
  test("resolves nested browserify buffer package", () => {
    const file =
      "/repo/libs/combined/node_modules/browserify/node_modules/buffer/index.js";
    expect(packageNameFromBundledFilePath(file)).toBe("buffer");
    expect(packageRootFromBundledFilePath(file, "buffer")).toBe(
      "/repo/libs/combined/node_modules/browserify/node_modules/buffer",
    );
  });

  test("nested esbuild path resolves innermost scoped package and version", () => {
    expect(packageNameFromBundledFilePath(NESTED_NOBLE_HASHES)).toBe("@noble/hashes");
    const entry = packageEntryFromBundledFilePath(NESTED_NOBLE_HASHES, repoRoot);
    expect(entry).not.toBeNull();
    expect(entry?.version).toBe("1.8.2");
    expect(entry?.npmDir.replace(/\\/g, "/")).toBe(
      path.join(repoRoot, "node_modules/wif/node_modules/@noble/hashes").replace(/\\/g, "/"),
    );
  });

  test("browserify graph includes buffer 5.2.1 and esbuild includes nested noble hashes", async () => {
    const deps = await listBundledDependencies();
    expect(deps.some((dep) => dep.name === "buffer" && dep.version === "5.2.1")).toBe(true);
    expect(deps.some((dep) => dep.id === "@noble/hashes@1.8.2")).toBe(true);
    expect(deps.some((dep) => dep.id === "base-x@5.0.1")).toBe(true);
    expect(deps.some((dep) => dep.id === "bs58@6.0.0")).toBe(true);
    expect(deps.some((dep) => dep.id === "bs58check@4.0.0")).toBe(true);
  });

  test("license check fails when a nested bundled package is omitted", async () => {
    const deps = await listBundledDependencies();
    const licenses = readFileSync(path.join(repoRoot, "THIRD-PARTY-LICENSES"), "utf8");
    const withoutNested = licenses.replace(/^## @noble\/hashes 1\.8\.2[\s\S]*?(?=^---$)/m, "");
    const errors = validateThirdPartyLicenses(withoutNested, deps);
    expect(errors.some((message) => message.includes("@noble/hashes@1.8.2"))).toBe(true);
  });
});