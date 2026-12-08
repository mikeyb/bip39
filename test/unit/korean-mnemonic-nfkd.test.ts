import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadAppMnemonic } from "../helpers/load-app-mnemonic.js";

const fixturesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../fixtures/vectors");
type TrezorVectors = Record<string, Array<[string, string, string, string]>>;
const trezor: TrezorVectors = JSON.parse(
  readFileSync(path.join(fixturesDir, "trezor-bip39-vectors.json"), "utf8"),
);

function phraseWithNormalization(mnemonic: string, form: "NFKC" | "NFC" | "NFD" | "NFKD"): string {
  return mnemonic
    .split(/\s+/)
    .map((word) => word.normalize(form))
    .join(" ");
}

describe("Korean BIP39 mnemonic normalization (#7)", () => {
  const { Mnemonic } = loadAppMnemonic();
  const korean = new Mnemonic("korean");
  const rows = trezor.korean ?? [];

  for (const [_entropy, mnemonic, seedHex] of rows) {
    const label = `${mnemonic.split(/\s+/).length} words (${seedHex.slice(0, 8)}…)`;
    it(`canonical NFKD seed matches Trezor vector: ${label}`, () => {
      const seed = korean.toSeed(mnemonic, "TREZOR");
      expect(seed).toBe(seedHex);
      expect(korean.check(mnemonic)).toBe(true);
    });

    for (const form of ["NFC", "NFD"] as const) {
      it(`${form} input matches NFKD seed: ${label}`, () => {
        const input = phraseWithNormalization(mnemonic, form);
        expect(korean.check(input)).toBe(true);
        expect(korean.toSeed(input, "TREZOR")).toBe(seedHex);
        expect(korean.toSeed(input, "TREZOR")).toBe(korean.toSeed(mnemonic, "TREZOR"));
      });
    }
  }
});