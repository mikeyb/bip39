import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { mnemonicToSeedSync } from "@scure/bip39";

type ParityCase = {
  mnemonic?: string;
  passphrase?: string;
  coin: string;
  tab: string;
  seed?: string;
  rootKey?: string;
  accountXprv?: string;
  accountXpub?: string;
  bip49AccountXprv?: string;
  bip49AccountXpub?: string;
  bip84AccountXprv?: string;
  bip84AccountXpub?: string;
  extendedPriv?: string;
  extendedPub?: string;
  rows?: Array<{ index: string; address: string; pubkey: string; privkey: string }>;
  kind?: string;
  path?: string;
  expected?: { xpub: string; xprv: string };
};

const fixturePath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../fixtures/bip32-bitcoin-evm-parity.json",
);

function loadParity() {
  const raw = JSON.parse(readFileSync(fixturePath, "utf8")) as {
    cases: ParityCase[];
  };
  return raw.cases;
}

function seedFromCase(c: ParityCase): Uint8Array {
  if (c.seed) {
    return Uint8Array.from(Buffer.from(c.seed, "hex"));
  }
  if (!c.mnemonic) throw new Error("no mnemonic");
  return mnemonicToSeedSync(c.mnemonic, c.passphrase ?? "");
}

// Lazy import built browser bundle exports via dynamic import of source module
async function loadBip32App() {
  return import("../../src/mnemonic/bip32-app.mjs");
}

describe("BIP32 / Bitcoin / EVM parity fixture", () => {
  const cases = loadParity();

  it("fixture is non-empty", () => {
    expect(cases.length).toBeGreaterThan(100);
  });

  for (const c of cases.filter((x) => x.kind === "bip32-vector")) {
    it(`bip32 vector ${c.vectorId} ${c.path}`, async () => {
      const { HDNode } = await loadBip32App();
      const network = {
        bip32: { private: 0x0488ade4, public: 0x0488b21e },
        pubKeyHash: 0x00,
        scriptHash: 0x05,
        wif: 0x80,
        bech32: "bc",
      };
      const root = HDNode.fromSeedHex(Buffer.from(seedFromCase(c)).toString("hex"), network);
      let node = root;
      const parts = (c.path ?? "m").split("/").slice(1);
      for (const part of parts) {
        if (!part) continue;
        const hardened = part.endsWith("'");
        const index = parseInt(part.replace("'", ""), 10);
        node = hardened ? node.deriveHardened(index) : node.derive(index);
      }
      if (c.expected?.xprv) {
        expect(node.toBase58()).toBe(c.expected.xprv);
      }
      expect(node.neutered().toBase58()).toBe(c.expected?.xpub);
    });
  }

  it("abandon mnemonic BTC BIP44 row 0 matches fixture snapshot", async () => {
    const sample = cases.find(
      (c) =>
        c.mnemonic?.startsWith("abandon abandon") &&
        c.coin === "BTC - Bitcoin" &&
        c.tab === "bip44" &&
        !c.kind,
    );
    expect(sample).toBeTruthy();
    const { HDNode, isBtcCoinName, btcAddressForRow } = await loadBip32App();
    expect(isBtcCoinName("BTC - Bitcoin")).toBe(true);
    const network = {
      bip32: { private: 0x0488ade4, public: 0x0488b21e },
      pubKeyHash: 0x00,
      scriptHash: 0x05,
      wif: 0x80,
      bech32: "bc",
    };
    const root = HDNode.fromSeedHex(Buffer.from(seedFromCase(sample!)).toString("hex"), network);
    expect(root.toBase58()).toBe(sample!.rootKey);
    let ext = root;
    for (const part of ["44'", "0'", "0'"]) {
      ext = ext.deriveHardened(parseInt(part, 10));
    }
    ext = ext.derive(0);
    const child = ext.derive(0);
    const row = sample!.rows?.[0];
    expect(row).toBeTruthy();
    const address = btcAddressForRow({
      network,
      pubkey: child.getPublicKeyBuffer(),
      segwit: false,
      isP2wpkh: false,
      isP2wpkhInP2sh: false,
      isP2wsh: false,
      isP2wshInP2sh: false,
    });
    expect(address).toBe(row!.address);
    expect(child.keyPair?.toWIF()).toBe(row!.privkey);
  });
});