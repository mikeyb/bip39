#!/usr/bin/env node
/**
 * Capture per-coin address/key parity from the standalone build (pre-@scure encoders).
 * Usage: npm run build:standalone && node test/scripts/capture-per-coin-parity.mjs
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const standalone = path.join(repoRoot, "bip39-standalone.html");
const outFile = path.join(repoRoot, "test/fixtures/per-coin-parity.json");

const SCENARIOS = [
  {
    id: "abandon",
    mnemonic:
      "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about",
    passphrase: "",
  },
  {
    id: "legal-winner",
    mnemonic: "legal winner thank year wave sausage worth useful legal winner thank yellow",
    passphrase: "",
  },
  {
    id: "abandon-trezor",
    mnemonic:
      "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about",
    passphrase: "TREZOR",
  },
];

const COINS = [
  "LTC - Litecoin",
  "LTCt - Litecoin Testnet",
  "DOGE - Dogecoin",
  "BCH - Bitcoin Cash",
  "XRP - Ripple",
  "XLM - Stellar",
  "ATOM - Cosmos Hub",
  "TRX - Tron",
];

const ACCOUNTS = [0, 1];
const ROW_COUNT = 10;

async function selectCoin(page, label) {
  await page.evaluate((coinLabel) => {
    const select = document.querySelector(".network");
    const opt = Array.from(select.options).find((o) => o.text === coinLabel);
    if (!opt) throw new Error(`missing coin ${coinLabel}`);
    select.value = opt.value;
    $(".network").trigger("change");
  }, label);
  await page.waitForTimeout(1500);
}

async function setAccount(page, account) {
  const coin = await page.evaluate(() => document.querySelector(".network")?.selectedOptions[0]?.text ?? "");
  if (coin === "XLM - Stellar") {
    return;
  }
  await page.locator("#bip44 .account").fill(String(account));
  await page.evaluate(() => {
    $("#bip44 .account").trigger("input");
  });
  await page.waitForTimeout(900);
}

async function setRowCount(page, count) {
  await page.locator(".rows-to-add").fill(String(count));
  await page.evaluate(() => {
    $(".rows-to-add").trigger("input");
  });
  await page.waitForTimeout(1200);
}

async function readSnapshot(page) {
  return page.evaluate(() => {
    const rows = [];
    const indexes = document.querySelectorAll(".index");
    const addresses = document.querySelectorAll(".address");
    const pubkeys = document.querySelectorAll(".pubkey");
    const privkeys = document.querySelectorAll(".privkey");
    for (let i = 0; i < indexes.length; i++) {
      rows.push({
        index: indexes[i].innerText.trim(),
        address: addresses[i]?.innerText.trim() ?? "",
        pubkey: pubkeys[i]?.innerText.trim() ?? "",
        privkey: privkeys[i]?.innerText.trim() ?? "",
      });
    }
    const g = (sel) => document.querySelector(sel)?.value ?? "";
    return {
      seed: g("#seed"),
      rootKey: g("#root-key"),
      accountXprv: g("#account-xprv-bip44"),
      accountXpub: g("#account-xpub-bip44"),
      rows,
    };
  });
}

if (!existsSync(standalone)) {
  console.error("Missing bip39-standalone.html — run npm run build:standalone first");
  process.exit(1);
}

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`file://${standalone}`);
await page.waitForSelector(".phrase");
await page.waitForFunction(() => document.querySelector(".network")?.options.length >= 10);

const cases = [];

for (const scenario of SCENARIOS) {
  for (const coin of COINS) {
    for (const account of ACCOUNTS) {
      await page.reload();
      await page.waitForSelector(".phrase");
      await page.waitForFunction(() => document.querySelector(".network")?.options.length >= 10);
      await page.locator(".phrase").fill(scenario.mnemonic);
      await page.locator(".passphrase").fill(scenario.passphrase);
      await page.waitForTimeout(500);
      await selectCoin(page, coin);
      await page.locator('a[href="#bip44"]').click();
      await page.waitForTimeout(400);
      await setRowCount(page, ROW_COUNT);
      await setAccount(page, account);
      const snap = await readSnapshot(page);
      cases.push({
        scenarioId: scenario.id,
        mnemonic: scenario.mnemonic,
        passphrase: scenario.passphrase,
        coin,
        tab: "bip44",
        account,
        bchAddressType: coin === "BCH - Bitcoin Cash" ? "cashaddr" : undefined,
        ...snap,
      });
    }
  }
}

const blob = JSON.stringify({ version: 1, capturedFromCommit: "37c76c2", cases }, null, 2);
const sha256 = createHash("sha256").update(blob).digest("hex");
writeFileSync(outFile, `${blob.slice(0, -1)},\n  "sha256": "${sha256}"\n}\n`);
console.log(`Wrote ${outFile} (${cases.length} cases, sha256=${sha256})`);
await browser.close();