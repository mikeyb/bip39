import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { bip38 } from "../../src/mnemonic/bip38-app.mjs";
import { BIP85 } from "../../src/mnemonic/bip85-app.mjs";
import { HDNode, toBip85RootBase58 } from "../../src/mnemonic/bip32-app.mjs";
import parityFixture from "../fixtures/bip32-bitcoin-evm-parity.json";
import nonXprvLegacy from "../fixtures/bip85-non-xprv-roots-legacy.json";

const fixture = JSON.parse(
  readFileSync(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../fixtures/bip38-bip85-parity.json"),
    "utf8",
  ),
) as {
  bip38Password: string;
  mnemonic: string;
  passphrase: string;
  bip38: Array<{
    coin: string;
    encrypted: string;
    decryptedWif: string;
  }>;
  bip85: Array<Record<string, unknown> & { id: string; application: string; output: string }>;
};

const BITCOIN_BIP32 = {
  messagePrefix: "\x18Bitcoin Signed Message:\n",
  bip32: { private: 0x0488ade4, public: 0x0488b21e },
  pubKeyHash: 0x00,
  scriptHash: 0x05,
  wif: 0x80,
};

const BTC_YPRV = {
  ...BITCOIN_BIP32,
  bip32: { public: 0x049d7cb0, private: 0x049d7878 },
};

const BTC_ZPRV = {
  ...BITCOIN_BIP32,
  bip32: { public: 0x04b24746, private: 0x04b2430c },
};

const BTC_TESTNET_VPRV = {
  messagePrefix: "\x18Bitcoin Signed Message:\n",
  bech32: "tb",
  bip32: { public: 0x045f1cf6, private: 0x045f18bc },
  pubKeyHash: 0x6f,
  scriptHash: 0xc4,
  wif: 0xef,
};

const LTC_NETWORK = {
  messagePrefix: "\x19Litecoin Signed Message:\n",
  bip32: { public: 0x019da462, private: 0x019d9cfe },
  pubKeyHash: 0x30,
  scriptHash: 0x32,
  wif: 0xb0,
};

const DOGE_NETWORK = {
  messagePrefix: "\x19Dogecoin Signed Message:\n",
  bip32: { public: 0x02facafd, private: 0x02fac398 },
  pubKeyHash: 0x1e,
  scriptHash: 0x16,
  wif: 0x9e,
};

function networkForNonXprv(id: string) {
  switch (id) {
    case "bip49_yprv":
      return BTC_YPRV;
    case "bip84_zprv":
      return BTC_ZPRV;
    case "testnet_vprv":
      return BTC_TESTNET_VPRV;
    case "ltc_ltub":
      return LTC_NETWORK;
    case "doge":
      return DOGE_NETWORK;
    default:
      return BITCOIN_BIP32;
  }
}

function rootFromParity(tab: string, coin: string): string {
  const row = (
    parityFixture as { cases: Array<{ mnemonic: string; tab: string; coin: string; rootKey: string }> }
  ).cases.find((c) => c.mnemonic === fixture.mnemonic && c.tab === tab && c.coin === coin);
  if (!row?.rootKey) throw new Error(`parity root missing for ${coin} ${tab}`);
  return row.rootKey;
}

describe("BIP38/BIP85 pre-swap parity fixture", () => {
  for (const row of fixture.bip38) {
    it(`BIP38 decrypt→encrypt round-trip for ${row.coin}`, () => {
      const decrypted = bip38.decrypt(row.encrypted, fixture.bip38Password);
      expect(decrypted.compressed).toBe(false);
      const encrypted = bip38.encrypt(decrypted.privateKey, false, fixture.bip38Password, () => {});
      expect(encrypted).toBe(row.encrypted);
    });
  }

  for (const row of fixture.bip85) {
    it(`BIP85 parity ${row.id}`, () => {
      let rootXprv: string;
      if (row.id.startsWith("non_xprv_")) {
        const id = String(row.id).replace(/^non_xprv_/, "");
        const legacyCase = (
          nonXprvLegacy as {
            cases: Array<{ id: string; rootKey?: string; coin?: string; tab: string }>;
          }
        ).cases.find((c) => c.id === id);
        const coin = row.coin as string;
        const tabHref = String(row.tabHref).replace(/^#/, "");
        const rootKeyB58 =
          legacyCase?.rootKey ?? rootFromParity(tabHref, coin);
        const net = networkForNonXprv(id);
        const root = HDNode.fromBase58(rootKeyB58, net);
        rootXprv = toBip85RootBase58(root, BITCOIN_BIP32);
      } else {
        const tabRow = (
          parityFixture as { cases: Array<{ mnemonic: string; tab: string; coin: string; rootKey: string }> }
        ).cases.find(
          (c) => c.mnemonic === fixture.mnemonic && c.coin === "BTC - Bitcoin" && c.tab === "bip44",
        );
        if (!tabRow?.rootKey) throw new Error("missing BTC bip44 root");
        const root = HDNode.fromBase58(tabRow.rootKey, BITCOIN_BIP32);
        rootXprv = toBip85RootBase58(root, BITCOIN_BIP32);
      }

      const master = BIP85.fromBase58(rootXprv);
      let got = "";
      switch (row.application) {
        case "bip39":
          got = master
            .deriveBIP39(row.language as number, row.words as 12 | 18 | 24, row.index as number)
            .toMnemonic();
          break;
        case "wif":
          got = master.deriveWIF(row.index as number).toWIF();
          break;
        case "xprv":
          got = master.deriveXPRV(row.index as number).toXPRV();
          break;
        case "hex":
          got = master.deriveHex(row.bytes as number, row.index as number).toEntropy();
          break;
        default:
          throw new Error(`unknown application ${row.application}`);
      }
      expect(got).toBe(row.output);
    });
  }
});