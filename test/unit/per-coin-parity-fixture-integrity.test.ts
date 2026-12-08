import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const fixturePath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../fixtures/per-coin-parity.json",
);

const PINNED_SHA256 =
  "c011d2801f8b96fd61580fb4ae8cbaa20395ee832f40befd4f35f4686bd7f902";

describe("per-coin parity fixture integrity", () => {
  it("is byte-identical to commit 1a4991a capture", () => {
    const onDisk = readFileSync(fixturePath, "utf8");
    const fromGit = execSync("git show 1a4991a:test/fixtures/per-coin-parity.json", {
      encoding: "utf8",
    });
    expect(onDisk).toBe(fromGit);
    expect(JSON.parse(onDisk).sha256).toBe(PINNED_SHA256);
  });

  it("XLM account 1 account-level keys in capture duplicate account 0 (1a4991a script skipped setAccount)", () => {
    const { cases } = JSON.parse(readFileSync(fixturePath, "utf8")) as {
      cases: Array<{ coin: string; account: number; accountXprv?: string; accountXpub?: string }>;
    };
    const xlm0 = cases.find((c) => c.coin === "XLM - Stellar" && c.account === 0);
    const xlm1 = cases.find((c) => c.coin === "XLM - Stellar" && c.account === 1);
    expect(xlm1?.accountXprv).toBe(xlm0?.accountXprv);

    const corrected = JSON.parse(
      readFileSync(
        path.resolve(
          path.dirname(fileURLToPath(import.meta.url)),
          "../fixtures/per-coin-parity-xlm-account-keys-corrected.json",
        ),
        "utf8",
      ),
    ) as { cases: Array<{ account: number; accountXprv: string }> };
    expect(corrected.cases.find((c) => c.account === 1)?.accountXprv).not.toBe(xlm0?.accountXprv);
  });
});