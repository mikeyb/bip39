import { describe, expect, test } from "vitest";
import {
  listBundledDependencies,
  packageNameFromBundledFilePath,
  packageRootFromBundledFilePath,
} from "../../scripts/bundled-deps.mjs";

describe("bundled-deps.mjs", () => {
  test("resolves nested browserify buffer package", () => {
    const file =
      "/repo/libs/combined/node_modules/browserify/node_modules/buffer/index.js";
    expect(packageNameFromBundledFilePath(file)).toBe("buffer");
    expect(packageRootFromBundledFilePath(file, "buffer")).toBe(
      "/repo/libs/combined/node_modules/browserify/node_modules/buffer",
    );
  });

  test("browserify graph includes buffer 5.2.1", async () => {
    const deps = await listBundledDependencies();
    expect(deps.some((dep) => dep.name === "buffer" && dep.version === "5.2.1")).toBe(true);
  });
});