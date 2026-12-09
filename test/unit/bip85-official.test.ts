import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { BIP85 } from "../../src/mnemonic/bip85-app.mjs";
import { deriveBip85MnemonicFromXprv } from "../helpers/bip85.js";

const vectors = JSON.parse(
  readFileSync(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../fixtures/bip85-vectors.json"),
    "utf8",
  ),
) as Array<Record<string, unknown>>;

describe("BIP85 official examples (@scure/@noble)", () => {
  it("derives 12-word child mnemonic from BIP xprv", () => {
    const v = vectors[0] as {
      root_xprv: string;
      language: number;
      words: 12;
      index: number;
      path: string;
      derived_mnemonic: string;
      derived_entropy_hex: string;
    };
    const got = deriveBip85MnemonicFromXprv(v.root_xprv, v.language, v.words, v.index);
    expect(got).toBe(v.derived_mnemonic);
    const entropy = BIP85.fromBase58(v.root_xprv).derive(v.path, 16);
    expect(entropy).toBe(v.derived_entropy_hex);
  });

  it("derives HD-Seed WIF entropy from BIP xprv", () => {
    const v = vectors[1] as {
      root_xprv: string;
      wif_index: number;
      path: string;
      derived_entropy_hex: string;
      derived_wif: string;
    };
    const engine = BIP85.fromBase58(v.root_xprv);
    expect(engine.derive(v.path, 32)).toBe(v.derived_entropy_hex);
    expect(engine.deriveWIF(v.wif_index).toWIF()).toBe(v.derived_wif);
  });
});