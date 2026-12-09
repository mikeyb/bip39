import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { encode as wifEncode } from "wif";
import { bip38 } from "../../src/mnemonic/bip38-app.mjs";

const vectors = JSON.parse(
  readFileSync(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../fixtures/bip38-vectors.json"),
    "utf8",
  ),
) as Array<{
  passphrase: string;
  encrypted: string;
  decrypted_wif: string;
}>;

describe("BIP38 official vectors (decrypt)", () => {
  for (const [i, v] of vectors.entries()) {
    it(`vector ${i + 1} decrypts to expected WIF`, () => {
      const result = bip38.decrypt(v.encrypted, v.passphrase) as {
        privateKey: Uint8Array;
        compressed: boolean;
      };
      const decoded = wifEncode({
        version: 0x80,
        privateKey: Buffer.from(result.privateKey),
        compressed: result.compressed,
      });
      expect(decoded).toBe(v.decrypted_wif);
    });
  }
});