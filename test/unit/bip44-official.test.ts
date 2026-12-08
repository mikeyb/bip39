import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { HDKey } from "@scure/bip32";
import { mnemonicToSeedSync } from "@scure/bip39";

const vectors = JSON.parse(
  readFileSync(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../fixtures/bip44-vectors.json"),
    "utf8",
  ),
) as Array<{
  mnemonic: string;
  passphrase: string;
  path: string;
  private_key_hex?: string;
}>;

describe("BIP44 reference paths", () => {
  it("m/44'/60'/0'/0/0 Ethereum private key for abandon mnemonic", () => {
    const v = vectors[1];
    const seed = mnemonicToSeedSync(v.mnemonic, v.passphrase);
    const child = HDKey.fromMasterSeed(seed).derive(v.path);
    const priv = child.privateKey;
    if (!priv) throw new Error("no priv");
    expect(`0x${Buffer.from(priv).toString("hex")}`).toBe(v.private_key_hex);
  });
});