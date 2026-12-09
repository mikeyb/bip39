import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const fixturePath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../fixtures/per-coin-parity.json",
);

/** Commit 1a4991a capture (blob 8285001); CI uses shallow checkout so we pin by digest. */
const PINNED_SHA256 =
  "c011d2801f8b96fd61580fb4ae8cbaa20395ee832f40befd4f35f4686bd7f902";

function captureDigest(parsed: {
  version: number;
  capturedFromCommit: string;
  cases: unknown[];
}): string {
  const blob = JSON.stringify(
    {
      version: parsed.version,
      capturedFromCommit: parsed.capturedFromCommit,
      cases: parsed.cases,
    },
    null,
    2,
  );
  return createHash("sha256").update(blob).digest("hex");
}

describe("per-coin parity fixture integrity", () => {
  it("matches 1a4991a capture digest (pinned sha256)", () => {
    const onDisk = readFileSync(fixturePath, "utf8");
    const parsed = JSON.parse(onDisk) as {
      sha256: string;
      version: number;
      capturedFromCommit: string;
      cases: unknown[];
    };
    expect(parsed.sha256).toBe(PINNED_SHA256);
    expect(captureDigest(parsed)).toBe(PINNED_SHA256);
  });

  it("XLM abandon account 0 has 20 rows (1a4991a default row count)", () => {
    const { cases } = JSON.parse(readFileSync(fixturePath, "utf8")) as {
      cases: Array<{ coin: string; account: number; rows: unknown[] }>;
    };
    const xlm0 = cases.find((c) => c.coin === "XLM - Stellar" && c.account === 0);
    expect(xlm0?.rows).toHaveLength(20);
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