import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { HDKey } from "@scure/bip32";

const vectors = JSON.parse(
  readFileSync(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../fixtures/bip32-vectors.json"),
    "utf8",
  ),
) as Array<{
  id: number;
  seed_hex: string;
  steps: Array<{ path: string; xprv: string }>;
}>;

describe("BIP32 official test vectors 1-5 (@scure/bip32 extended keys)", () => {
  for (const vector of vectors) {
    describe(`vector ${vector.id}`, () => {
      for (const step of vector.steps) {
        it(`${step.path} matches reference xprv`, () => {
          const seed = Buffer.from(vector.seed_hex, "hex");
          const node = HDKey.fromMasterSeed(seed).derive(step.path);
          expect(node.privateExtendedKey).toBe(step.xprv);
        });
      }
    });
  }
});