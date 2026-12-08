import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Window } from "happy-dom";
import { mnemonicToSeedSync } from "@scure/bip39";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const bundle = readFileSync(path.join(repoRoot, "src/js/bip39-mnemonic.js"), "utf8");

function loadExports() {
  const window = new Window({ url: "http://localhost/" });
  const g = window as unknown as Record<string, unknown>;
  g.window = window;
  g.crypto = globalThis.crypto;
  window.eval(bundle);
  return g.__bip39MnemonicExports as {
    pbkdf2SeedBytes: (
      mnemonic: string,
      passphrase: string,
      rounds: number,
      language: string,
    ) => Uint8Array;
    pbkdf2SeedBytesPreferWebCrypto: (
      mnemonic: string,
      passphrase: string,
      rounds: number,
      language: string,
    ) => Promise<Uint8Array>;
  };
}

describe("PBKDF2 seed: WebCrypto and noble pbkdf2 agree", () => {
  it("English abandon mnemonic + TREZOR", async () => {
    const phrase =
      "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
    const expected = mnemonicToSeedSync(phrase, "TREZOR");
    const exports = loadExports();
    const syncNoble = exports.pbkdf2SeedBytes(phrase, "TREZOR", 2048, "english");
    const viaWeb = await exports.pbkdf2SeedBytesPreferWebCrypto(
      phrase,
      "TREZOR",
      2048,
      "english",
    );
    expect(Buffer.from(syncNoble)).toEqual(Buffer.from(expected));
    expect(Buffer.from(viaWeb)).toEqual(Buffer.from(expected));
    expect(exports.pbkdf2SeedBytes(phrase, "TREZOR", 2048, "english")).toEqual(syncNoble);
  });

  it("custom 4096 rounds", async () => {
    const phrase =
      "legal winner thank year wave sausage worth useful legal winner thank yellow";
    const exports = loadExports();
    const syncNoble = exports.pbkdf2SeedBytes(phrase, "", 4096, "english");
    const viaWeb = await exports.pbkdf2SeedBytesPreferWebCrypto(phrase, "", 4096, "english");
    expect(Buffer.from(viaWeb)).toEqual(Buffer.from(syncNoble));
  });
});