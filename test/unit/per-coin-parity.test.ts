import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { mnemonicToSeedSync } from "@scure/bip39";
import golden from "../fixtures/golden-v0.5.6.json";

type ParityCase = {
  scenarioId: string;
  mnemonic: string;
  passphrase: string;
  coin: string;
  tab: string;
  account: number;
  rows: Array<{ index: string; address: string; pubkey: string; privkey: string }>;
  rootKey?: string;
  accountXprv?: string;
  accountXpub?: string;
};

const fixturePath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../fixtures/per-coin-parity.json",
);

function loadCases(): ParityCase[] {
  const raw = JSON.parse(readFileSync(fixturePath, "utf8")) as { cases: ParityCase[] };
  return raw.cases;
}

async function deriveRow(c: ParityCase, rowIndex: number) {
  const { HDNode, btcAddressForRow, coins, uncompressedPubkeyFromPrivate } = await import(
    "../../src/mnemonic/bip32-app.mjs"
  );
  const seedHex = Buffer.from(mnemonicToSeedSync(c.mnemonic, c.passphrase)).toString("hex");

  if (c.coin === "XLM - Stellar") {
    const pathStr = `m/44'/148'/${rowIndex}'`;
    const keys = coins.stellarRow(pathStr, seedHex);
    return {
      index: pathStr,
      address: keys.address,
      pubkey: keys.pubkey,
      privkey: keys.privkey,
    };
  }

  const network =
    c.coin === "LTC - Litecoin"
      ? { pubKeyHash: 0x30, scriptHash: 0x32, wif: 0xb0, bech32: "ltc" }
      : c.coin === "LTCt - Litecoin Testnet"
        ? { pubKeyHash: 0x6f, scriptHash: 0xc4, wif: 0xef, bech32: "litecointestnet" }
        : c.coin === "DOGE - Dogecoin"
          ? { pubKeyHash: 0x1e, scriptHash: 0x16, wif: 0x9e }
          : { pubKeyHash: 0x00, scriptHash: 0x05, wif: 0x80 };

  const coinMap: Record<string, number> = {
    "LTC - Litecoin": 2,
    "LTCt - Litecoin Testnet": 1,
    "DOGE - Dogecoin": 3,
    "BCH - Bitcoin Cash": 145,
    "XRP - Ripple": 144,
    "ATOM - Cosmos Hub": 118,
    "TRX - Tron": 195,
  };
  const slip = coinMap[c.coin];
  if (slip === undefined) throw new Error(`unknown coin ${c.coin}`);

  let root = HDNode.fromSeedHex(seedHex, network);
  root = root.deriveHardened(44).deriveHardened(slip).deriveHardened(c.account);
  root = root.derive(0).derive(rowIndex);
  const keyPair = root.keyPair;
  if (!keyPair) throw new Error("missing keypair");

  let address = btcAddressForRow({
    network,
    pubkey: root.getPublicKeyBuffer(),
    segwit: false,
    isP2wpkh: false,
    isP2wpkhInP2sh: false,
    isP2wsh: false,
    isP2wshInP2sh: false,
  });
  let privkey = keyPair.toWIF();
  let pubkey = keyPair.getPublicKeyBuffer().toString("hex");

  if (c.coin === "XRP - Ripple") {
    privkey = coins.xrpPrivkeyFromWif(privkey);
    address = coins.xrpAddressFromLegacy(address);
  }
  if (c.coin === "BCH - Bitcoin Cash") {
    address = coins.bchToCashAddress(address);
  }
  if (c.coin === "ATOM - Cosmos Hub") {
    const pubBytes = new Uint8Array(root.getPublicKeyBuffer());
    address = coins.cosmosAddress(pubBytes, "cosmos");
    pubkey = coins.cosmosAminoPubkey(pubBytes, "cosmos");
    privkey = coins.cosmosPrivkeyBase64(new Uint8Array(keyPair.d!.toBuffer(32)));
  }
  if (c.coin === "TRX - Tron") {
    const uncomp = uncompressedPubkeyFromPrivate(new Uint8Array(keyPair.d!.toBuffer(32)));
    address = coins.tronAddressFromUncompressedPubkey(uncomp);
    privkey = keyPair.d!.toBuffer(32).toString("hex");
  }

  return {
    index: `m/44'/${slip}'/${c.account}'/0/${rowIndex}`,
    address,
    pubkey,
    privkey,
  };
}

describe("per-coin parity fixture", () => {
  const cases = loadCases();

  it("fixture has expected scenario count", () => {
    expect(cases.length).toBe(48);
  });

  it("abandon mnemonic rows match v0.5.6 golden for supported coins", () => {
    const goldenCoins = golden.coins as Record<string, typeof golden.coins extends Record<string, infer R> ? R : never>;
    for (const coin of Object.keys(goldenCoins)) {
      if (!coin.match(/LTC|DOGE|BCH|XRP|XLM|ATOM|TRX/)) continue;
      const g0 = goldenCoins[coin][0];
      const sample = cases.find(
        (c) => c.scenarioId === "abandon" && c.coin === coin && c.account === 0,
      );
      expect(sample?.rows[0]?.address).toBe(g0.address);
    }
  });

  for (const c of cases) {
    for (let row = 0; row < c.rows.length; row++) {
      it(`${c.scenarioId} ${c.coin} account ${c.account} row ${row}`, async () => {
        const expected = c.rows[row];
        const actual = await deriveRow(c, row);
        expect(actual.index).toBe(expected.index);
        expect(actual.address).toBe(expected.address);
        expect(actual.pubkey).toBe(expected.pubkey);
        expect(actual.privkey).toBe(expected.privkey);
      });
    }
  }
});