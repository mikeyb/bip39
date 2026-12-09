#!/usr/bin/env node
/**
 * Capture BIP38 / BIP85 parity from standalone build (pre-@scure swap baseline).
 * Usage: npm run build:standalone && node test/scripts/capture-bip38-bip85-parity.mjs
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { bip38 } from "../../src/mnemonic/bip38-app.mjs";
import { encode as wifEncode } from "wif";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const standalone = path.join(repoRoot, "bip39-standalone.html");
const outFile = path.join(repoRoot, "test/fixtures/bip38-bip85-parity.json");

const MNEMONIC =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const PASSPHRASE = "";
const BIP38_PASSWORD = "bip38-parity-pass";

/** Coins whose BIP44 row keeps a BIP38-encrypted WIF (6P…) in the private-key column. */
const BIP38_COINS = [
  { coin: "BTC - Bitcoin", tab: "bip44" },
  { coin: "BTC - Bitcoin Testnet", tab: "bip44" },
  { coin: "BTC - Bitcoin RegTest", tab: "bip44" },
  { coin: "LTC - Litecoin", tab: "bip44" },
  { coin: "LTCt - Litecoin Testnet", tab: "bip44" },
  { coin: "DOGE - Dogecoin", tab: "bip44" },
  { coin: "BCH - Bitcoin Cash", tab: "bip44" },
];

const BIP85_NON_XPRV = JSON.parse(
  readFileSync(path.join(repoRoot, "test/fixtures/bip85-non-xprv-roots-legacy.json"), "utf8"),
);

async function selectCoinAndTab(page, coinLabel, tabHref) {
  await page.evaluate(
    ({ coin, tab }) => {
      const select = document.querySelector(".network");
      const opt = Array.from(select.options).find((o) => o.text === coin);
      if (!opt) throw new Error(`missing coin ${coin}`);
      select.value = opt.value;
      window.$(".network").trigger("change");
      window.$(`a[href="${tab}"]`).tab("show");
    },
    { coin: coinLabel, tab: tabHref },
  );
  await page.waitForTimeout(500);
}

function decryptRoundTrip(encrypted) {
  const result = bip38.decrypt(encrypted, BIP38_PASSWORD);
  const wif = wifEncode({
    version: 0x80,
    privateKey: Buffer.from(result.privateKey),
    compressed: result.compressed,
  });
  return { decryptedWif: wif, compressed: result.compressed };
}

async function readFirstRow(page) {
  return page.evaluate(() => {
    const index = document.querySelector(".index")?.innerText?.trim() ?? "";
    const privkey = document.querySelector(".privkey")?.innerText?.trim() ?? "";
    const address = document.querySelector(".address")?.innerText?.trim() ?? "";
    return { index, privkey, address };
  });
}

async function setPhraseAndCoinForNonXprv(page, mnemonic, c) {
  await page.locator(".phrase").fill(mnemonic);
  if (c.coin) {
    await selectCoinAndTab(page, c.coin, `#${c.tab}`);
  }
}

async function setBip85App(page, app) {
  await page.locator("#bip85-application").selectOption(app);
  await page.locator("#bip85-application").dispatchEvent("input");
  await page.waitForTimeout(400);
}

if (!existsSync(standalone)) {
  console.error("Missing bip39-standalone.html — run npm run build:standalone first");
  process.exit(1);
}

const browser = await chromium.launch();

async function openFresh(page) {
  await page.goto(`file://${standalone}`);
  await page.waitForSelector(".phrase");
  await page.locator(".phrase").fill(MNEMONIC);
  await page.locator(".passphrase").fill(PASSPHRASE);
  await page.waitForTimeout(400);
}

const bip38Page = await browser.newPage();
await openFresh(bip38Page);

const bip38Cases = [];

await bip38Page.locator(".use-bip38").check();
await bip38Page.locator(".bip38-password").fill(BIP38_PASSWORD);
await bip38Page.waitForTimeout(200);

for (const entry of BIP38_COINS) {
  await selectCoinAndTab(bip38Page, entry.coin, `#${entry.tab}`);
  await bip38Page.locator(".index").first().waitFor({ timeout: 120_000 });
  const row = await readFirstRow(bip38Page);
  if (!row.privkey.startsWith("6P")) {
    throw new Error(`${entry.coin} expected BIP38 privkey, got ${row.privkey.slice(0, 20)}`);
  }
  const roundTrip = decryptRoundTrip(row.privkey);
  if (roundTrip.compressed !== false) {
    throw new Error(`${entry.coin} expected uncompressed decrypt`);
  }
  bip38Cases.push({
    coin: entry.coin,
    tab: entry.tab,
    path: row.index,
    address: row.address,
    encrypted: row.privkey,
    decryptedWif: roundTrip.decryptedWif,
  });
}

await bip38Page.close();

const bip85Page = await browser.newPage();
await openFresh(bip85Page);
await bip85Page.locator(".showBip85").check();
await bip85Page.locator("#bip85-application").waitFor({ state: "visible", timeout: 60_000 });
await bip85Page.waitForTimeout(200);

const page = bip85Page;
const bip85Cases = [];

async function captureBip85(caseMeta, setup) {
  if (caseMeta.coin) {
    await selectCoinAndTab(page, caseMeta.coin, caseMeta.tabHref);
    await page.waitForTimeout(600);
  } else if (caseMeta.rootKey) {
    await page.locator("#root-key").fill(caseMeta.rootKey);
    await page.waitForTimeout(300);
  }
  await setup();
  const value = await page.locator("#bip85Field").inputValue();
  if (!value) throw new Error(`empty BIP85 field for ${caseMeta.id}`);
  bip85Cases.push({ ...caseMeta, output: value });
}

await selectCoinAndTab(page, "BTC - Bitcoin", "#bip44");
for (const words of [12, 18, 24]) {
  for (const index of [0, 5, 42]) {
    await captureBip85(
      { id: `btc_bip39_${words}w_${index}`, application: "bip39", words, language: 0, index },
      async () => {
        await setBip85App(page, "bip39");
        await page.locator("#bip85-mnemonic-length").selectOption(String(words));
        await page.locator("#bip85-index").fill(String(index));
      },
    );
  }
}

for (const index of [0, 3]) {
  await captureBip85(
    { id: `btc_wif_${index}`, application: "wif", index },
    async () => {
      await setBip85App(page, "wif");
      await page.locator("#bip85-index").fill(String(index));
    },
  );
}

for (const index of [0, 2]) {
  await captureBip85(
    { id: `btc_xprv_${index}`, application: "xprv", index },
    async () => {
      await setBip85App(page, "xprv");
      await page.locator("#bip85-index").fill(String(index));
    },
  );
}

for (const bytes of [16, 32, 64]) {
  await captureBip85(
    { id: `btc_hex_${bytes}b_0`, application: "hex", bytes, index: 0 },
    async () => {
      await setBip85App(page, "hex");
      await page.locator("#bip85-bytes").fill(String(bytes));
      await page.locator("#bip85-index").fill("0");
    },
  );
}

for (const c of BIP85_NON_XPRV.cases) {
  await setPhraseAndCoinForNonXprv(page, MNEMONIC, c);
  await captureBip85(
    {
      id: `non_xprv_${c.id}`,
      application: "bip39",
      coin: c.coin,
      tabHref: `#${c.tab}`,
      rootKeyPrefix: c.rootKeyPrefix,
      words: BIP85_NON_XPRV.words,
      language: BIP85_NON_XPRV.language,
      index: c.index,
    },
    async () => {
      await setBip85App(page, "bip39");
      await page.locator("#bip85-mnemonic-length").selectOption(String(BIP85_NON_XPRV.words));
      await page.locator("#bip85-index").fill(String(c.index));
    },
  );
}

await browser.close();

const payload = {
  capturedFrom: "7421c15 master (pre-B2d @scure BIP38/BIP85)",
  mnemonic: MNEMONIC,
  passphrase: PASSPHRASE,
  bip38Password: BIP38_PASSWORD,
  bip38: bip38Cases,
  bip85: bip85Cases,
};

const blob = JSON.stringify(payload, null, 2);
const digest = createHash("sha256").update(blob).digest("hex");
writeFileSync(outFile, blob);
console.log(`wrote ${outFile} (${bip38Cases.length} BIP38, ${bip85Cases.length} BIP85 cases), sha256=${digest}`);