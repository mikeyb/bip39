#!/usr/bin/env node
/**
 * Derive corrected BIP38 row keys (fixes B2c Uint8Array(bufferLike) zero-scalar bug).
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mnemonicToSeedSync } from "@scure/bip39";
import { decode as wifDecode, encode as wifEncode } from "wif";
import { bip38 } from "../../src/mnemonic/bip38-app.mjs";
import { HDNode } from "../../src/mnemonic/bip32-app.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const MNEMONIC =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const BIP38_PASSWORD = "bip38-parity-pass";

const COINS = [
  { coin: "BTC - Bitcoin", slip44: 0 },
  { coin: "BTC - Bitcoin Testnet", slip44: 1 },
  { coin: "BTC - Bitcoin RegTest", slip44: 1 },
  { coin: "LTC - Litecoin", slip44: 2 },
  { coin: "LTCt - Litecoin Testnet", slip44: 1 },
  { coin: "DOGE - Dogecoin", slip44: 3 },
  { coin: "BCH - Bitcoin Cash", slip44: 145 },
];

const BITCOIN_MAIN = {
  messagePrefix: "\x18Bitcoin Signed Message:\n",
  bip32: { private: 0x0488ade4, public: 0x0488b21e },
  pubKeyHash: 0x00,
  scriptHash: 0x05,
  wif: 0x80,
};

const TESTNET = {
  messagePrefix: "\x18Bitcoin Signed Message:\n",
  bech32: "tb",
  bip32: { private: 0x04358394, public: 0x043587cf },
  pubKeyHash: 0x6f,
  scriptHash: 0xc4,
  wif: 0xef,
};

const LTC = {
  messagePrefix: "\x19Litecoin Signed Message:\n",
  bip32: { public: 0x019da462, private: 0x019d9cfe },
  pubKeyHash: 0x30,
  scriptHash: 0x32,
  wif: 0xb0,
};

const DOGE = {
  messagePrefix: "\x19Dogecoin Signed Message:\n",
  bip32: { public: 0x02facafd, private: 0x02fac398 },
  pubKeyHash: 0x1e,
  scriptHash: 0x16,
  wif: 0x9e,
};

const BCH = {
  messagePrefix: "\x19Bitcoin Cash Signed Message:\n",
  bip32: { public: 0x0488b21e, private: 0x0488ade4 },
  pubKeyHash: 0x00,
  scriptHash: 0x05,
  wif: 0x80,
};

function networkFor(coin) {
  if (coin.includes("Testnet") || coin.includes("RegTest")) return TESTNET;
  if (coin.startsWith("LTC")) return LTC;
  if (coin.startsWith("DOGE")) return DOGE;
  if (coin.startsWith("BCH")) return BCH;
  return BITCOIN_MAIN;
}

function privateKeyBytes(node) {
  const hex = node.keyPair.d.toBuffer(32).toString("hex");
  return Buffer.from(hex, "hex");
}

const cases = [];
for (const entry of COINS) {
  const network = networkFor(entry.coin);
  const seed = mnemonicToSeedSync(MNEMONIC, "");
  const root = HDNode.fromSeedHex(Buffer.from(seed).toString("hex"), network);
  const node = root
    .deriveHardened(44)
    .deriveHardened(entry.slip44)
    .deriveHardened(0)
    .derive(0)
    .derive(0);
  const privateKey = privateKeyBytes(node);
  const rowWif = wifEncode({ version: network.wif, privateKey, compressed: false });
  const encrypted = bip38.encrypt(privateKey, false, BIP38_PASSWORD, () => {});
  cases.push({
    coin: entry.coin,
    tab: "bip44",
    path: `m/44'/${entry.slip44}'/0'/0/0`,
    rowWif,
    encrypted,
  });
}

const out = {
  label: "BIP38 corrected row keys (post B2c scalarBuffer fix)",
  mnemonic: MNEMONIC,
  bip38Password: BIP38_PASSWORD,
  replacesLegacyBip38RowsIn: "test/fixtures/bip38-bip85-parity.json",
  cases,
};

const outPath = path.join(repoRoot, "test/fixtures/bip38-bip85-parity-bip38-corrected.json");
writeFileSync(outPath, `${JSON.stringify(out, null, 2)}\n`);
console.log("wrote", outPath, cases.length, "cases");