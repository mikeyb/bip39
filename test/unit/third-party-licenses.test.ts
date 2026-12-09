import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

describe("THIRD-PARTY-LICENSES", () => {
  test("lists every npm package bundled into bip39-standalone.html", () => {
    const result = spawnSync(process.execPath, ["scripts/check-third-party-licenses.mjs"], {
      cwd: repoRoot,
      encoding: "utf8",
    });
    expect(result.status, result.stderr || result.stdout).toBe(0);
  });
});