import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadAppMnemonic } from "../helpers/load-app-mnemonic.js";

type ParityFile = {
  cases: Array<{
    lang: string;
    entropy: string;
    phrase: string;
    seedTreZor: string;
  }>;
};

const parity: ParityFile = JSON.parse(
  readFileSync(
    path.join(
      path.dirname(fileURLToPath(import.meta.url)),
      "../fixtures/sjcl-mnemonic-parity.json",
    ),
    "utf8",
  ),
);

describe("BIP39 app Mnemonic matches recorded sjcl parity fixtures", () => {
  const { Mnemonic } = loadAppMnemonic();

  for (const row of parity.cases) {
    it(`${row.lang} ${row.entropy}`, () => {
      const m = new Mnemonic(row.lang);
      const entropy = Buffer.from(row.entropy, "hex");
      expect(m.toMnemonic(entropy)).toBe(row.phrase);
      expect(m.check(row.phrase)).toBe(true);
      expect(m.toSeed(row.phrase, "TREZOR")).toBe(row.seedTreZor);
    });
  }
});