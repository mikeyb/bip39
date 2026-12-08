import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { entropyToMnemonic, mnemonicToSeedSync, validateMnemonic } from "@scure/bip39";
import { wordlist as english } from "@scure/bip39/wordlists/english.js";
import { wordlist as japanese } from "@scure/bip39/wordlists/japanese.js";
import { wordlist as spanish } from "@scure/bip39/wordlists/spanish.js";
import { wordlist as chineseSimplified } from "@scure/bip39/wordlists/simplified-chinese.js";
import { wordlist as chineseTraditional } from "../../node_modules/@scure/bip39/wordlists/traditional-chinese.js";
import { wordlist as french } from "@scure/bip39/wordlists/french.js";
import { wordlist as italian } from "@scure/bip39/wordlists/italian.js";
import { wordlist as korean } from "@scure/bip39/wordlists/korean.js";
import { wordlist as czech } from "@scure/bip39/wordlists/czech.js";
import { wordlist as portuguese } from "@scure/bip39/wordlists/portuguese.js";
import { loadAppMnemonic } from "../helpers/load-app-mnemonic.js";

const fixturesDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../fixtures/vectors");

type TrezorVectors = Record<string, Array<[string, string, string, string]>>;

const trezor: TrezorVectors = JSON.parse(
  readFileSync(path.join(fixturesDir, "trezor-bip39-vectors.json"), "utf8"),
);

const wordlists: Record<string, string[]> = {
  english,
  japanese,
  spanish,
  chinese_simplified: chineseSimplified,
  chinese_traditional: chineseTraditional,
  french,
  italian,
  korean,
  czech,
  portuguese,
};

describe("BIP39 Trezor vectors (@scure/bip39)", () => {
  for (const [language, rows] of Object.entries(trezor)) {
    const wl = wordlists[language];
    if (!wl) continue;
    for (const [entropyHex, mnemonic, seedHex] of rows) {
      it(`${language}: ${mnemonic.split(" ").length} words`, () => {
        const entropy = Buffer.from(entropyHex, "hex");
        expect(entropyToMnemonic(entropy, wl)).toBe(mnemonic);
        expect(validateMnemonic(mnemonic, wl)).toBe(true);
        expect(Buffer.from(mnemonicToSeedSync(mnemonic, "TREZOR")).toString("hex")).toBe(
          seedHex,
        );
      });
    }
  }
});

describe("BIP39 app Mnemonic (sjcl) matches Trezor English seed", () => {
  it("abandon mnemonic + TREZOR seed matches published hex", () => {
    const { Mnemonic } = loadAppMnemonic();
    const m = new Mnemonic("english");
    const phrase =
      "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
    const seed = m.toSeed(phrase, "TREZOR");
    expect(seed).toBe(
      "c55257c360c07c72029aebc1b53c05ed0362ada38ead3e3e9efa3708e53495531f09a6987599d18264c1e1c92f2cf141630c7a3c4ab7c81b2f001698e7463b04",
    );
  });
});