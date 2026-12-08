#!/usr/bin/env node
/**
 * One-off helper: capture golden derivation rows from the current standalone build.
 * Usage: npm run build:standalone && npm run capture:golden
 */
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const standalone = path.join(repoRoot, "bip39-standalone.html");
const outFile = path.join(repoRoot, "test/fixtures/golden-v0.5.6.json");

const MNEMONIC =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const PASSPHRASE = "";
const ROW_LIMIT = 3;

const COINS = [
  "BTC - Bitcoin",
  "BTC - Bitcoin Testnet",
  "BTC - Bitcoin RegTest",
  "ETH (EVM Networks)",
  "LTC - Litecoin",
  "DOGE - Dogecoin",
  "BCH - Bitcoin Cash",
  "XRP - Ripple",
  "XLM - Stellar",
  "ATOM - Cosmos Hub",
  "TRX - Tron",
];

async function selectCoin(page, label) {
  await page.evaluate((coinLabel) => {
    const select = document.querySelector(".network");
    const opt = Array.from(select.options).find((o) => o.text === coinLabel);
    if (!opt) throw new Error(`missing coin ${coinLabel}`);
    select.value = opt.value;
    $(".network").trigger("change");
  }, label);
  await page.waitForTimeout(2500);
}

async function readRows(page, limit) {
  return page.evaluate((n) => {
    const rows = [];
    const indexes = document.querySelectorAll(".index");
    const addresses = document.querySelectorAll(".address");
    const pubkeys = document.querySelectorAll(".pubkey");
    const privkeys = document.querySelectorAll(".privkey");
    for (let i = 0; i < Math.min(n, indexes.length); i++) {
      rows.push({
        index: indexes[i].innerText.trim(),
        address: addresses[i]?.innerText.trim() ?? "",
        pubkey: pubkeys[i]?.innerText.trim() ?? "",
        privkey: privkeys[i]?.innerText.trim() ?? "",
      });
    }
    return rows;
  }, limit);
}

if (!fs.existsSync(standalone)) {
  console.error("Missing bip39-standalone.html — run npm run build:standalone first");
  process.exit(1);
}

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`file://${standalone}`);
await page.waitForSelector(".phrase");
await page.waitForFunction(() => document.querySelector(".network")?.options.length > 10);

await page.locator(".phrase").fill(MNEMONIC);
if (PASSPHRASE) await page.locator(".passphrase").fill(PASSPHRASE);
await page.waitForTimeout(1000);

const snapshot = {
  version: "v0.5.6",
  capturedFrom: "bip39-standalone.html",
  mnemonic: MNEMONIC,
  passphrase: PASSPHRASE,
  tab: "bip44",
  rowLimit: ROW_LIMIT,
  coins: {},
};

for (const coin of COINS) {
  await selectCoin(page, coin);
  snapshot.coins[coin] = await readRows(page, ROW_LIMIT);
}

fs.writeFileSync(outFile, `${JSON.stringify(snapshot, null, 2)}\n`);
console.log(`Wrote ${outFile}`);
await browser.close();