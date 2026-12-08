import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { HDKey } from "@scure/bip32";

const fixture = JSON.parse(
  readFileSync(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../fixtures/bip32-vectors.json"),
    "utf8",
  ),
) as {
  valid_vectors: Array<{
    id: number;
    seed_hex: string;
    steps: Array<{ path: string; xpub: string; xprv: string }>;
  }>;
  invalid_extended_keys: string[];
};

describe("BIP32 official test vectors (bip-0032.mediawiki)", () => {
  for (const vector of fixture.valid_vectors) {
    describe(`vector ${vector.id}`, () => {
      for (const step of vector.steps) {
        it(`${step.path} matches reference xpub and xprv`, () => {
          const seed = Buffer.from(vector.seed_hex, "hex");
          const node = HDKey.fromMasterSeed(seed).derive(step.path);
          expect(node.publicExtendedKey).toBe(step.xpub);
          expect(node.privateExtendedKey).toBe(step.xprv);
        });
      }
    });
  }

  describe("vector 5 (invalid extended keys)", () => {
    for (const key of fixture.invalid_extended_keys) {
      it(`rejects ${key.slice(0, 16)}…`, () => {
        expect(() => HDKey.fromExtendedKey(key)).toThrow();
      });
    }
  });
});