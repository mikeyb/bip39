import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BIP85 } from "../../src/mnemonic/bip85-app.mjs";
import { describe, expect, it } from "vitest";
import { HDNode, toBip85RootBase58 } from "../../src/mnemonic/bip32-app.mjs";
import parityFixture from "../fixtures/bip32-bitcoin-evm-parity.json";

const legacy = JSON.parse(
  readFileSync(
    path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      "../fixtures/bip85-non-xprv-roots-legacy.json",
    ),
    "utf8",
  ),
) as {
  language: number;
  words: number;
  mnemonic: string;
  cases: Array<{
    id: string;
    tab: string;
    coin?: string;
    rootKey?: string;
    rootKeyPrefix: string;
    index: number;
    mnemonic: string;
  }>;
};

const BITCOIN_BIP32 = {
  bip32: { private: 0x0488ade4, public: 0x0488b21e },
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

const BTC_MAIN = {
  messagePrefix: "\x18Bitcoin Signed Message:\n",
  bech32: "bc",
  bip32: { private: 0x0488ade4, public: 0x0488b21e },
  pubKeyHash: 0x00,
  scriptHash: 0x05,
  wif: 0x80,
};

const BTC_YPRV = {
  ...BTC_MAIN,
  bip32: { public: 0x049d7cb0, private: 0x049d7878 },
};

const BTC_ZPRV = {
  ...BTC_MAIN,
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

function rootFromParity(tab: string, coin: string): string {
  const row = (parityFixture as { cases: Array<{ mnemonic: string; tab: string; coin: string; rootKey: string }> })
    .cases.find((c) => c.mnemonic === legacy.mnemonic && c.tab === tab && c.coin === coin);
  if (!row?.rootKey) throw new Error(`parity root missing for ${coin} ${tab}`);
  return row.rootKey;
}

function networkForCase(id: string) {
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
      return BTC_MAIN;
  }
}

describe("BIP85 root re-encode for non-xprv extended keys", () => {
  for (const c of legacy.cases) {
    it(`matches v0.5.6-legacy BIP39 output for ${c.id}`, () => {
      const rootKeyB58 =
        c.rootKey ??
        rootFromParity(
          c.tab,
          c.coin ??
            (c.id === "testnet_vprv" ? "BTC - Bitcoin Testnet" : "BTC - Bitcoin"),
        );

      expect(rootKeyB58.startsWith(c.rootKeyPrefix)).toBe(true);

      const net = networkForCase(c.id);
      const root = HDNode.fromBase58(rootKeyB58, net);
      expect(root.toBase58()).toBe(rootKeyB58);

      const xprv = toBip85RootBase58(root, BITCOIN_BIP32);
      expect(xprv.startsWith("xprv")).toBe(true);

      const got = BIP85.fromBase58(xprv)
        .deriveBIP39(legacy.language, legacy.words as 12, c.index)
        .toMnemonic();
      expect(got).toBe(c.mnemonic);
    });
  }
});