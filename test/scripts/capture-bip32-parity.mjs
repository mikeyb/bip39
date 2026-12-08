#!/usr/bin/env node
/**
 * Capture derivation parity snapshot from the standalone build (master baseline).
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { entropyToMnemonic } from "@scure/bip39";
import { wordlist as english } from "@scure/bip39/wordlists/english.js";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const standalone = path.join(repoRoot, "bip39-standalone.html");
const outFile = path.join(repoRoot, "test/fixtures/bip32-bitcoin-evm-parity.json");
const bip32Fixture = JSON.parse(
  readFileSync(path.join(repoRoot, "test/fixtures/bip32-vectors.json"), "utf8"),
);

const SCENARIOS = [
  { mnemonic: "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about", passphrase: "" },
  { mnemonic: "legal winner thank year wave sausage worth useful legal winner thank yellow", passphrase: "" },
  { mnemonic: "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about", passphrase: "TREZOR" },
];

function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

for (let i = 0; i < 60; i++) {
  const rnd = mulberry32(0x21 + i);
  const entropy = new Uint8Array(16);
  for (let j = 0; j < entropy.length; j++) entropy[j] = Math.floor(rnd() * 256);
  SCENARIOS.push({ mnemonic: entropyToMnemonic(entropy, english), passphrase: i % 5 === 0 ? "TREZOR" : "" });
}

const COIN_TABS = [
  { coin: "BTC - Bitcoin", tabs: ["bip44", "bip49", "bip84", "bip32"] },
  { coin: "BTC - Bitcoin Testnet", tabs: ["bip44", "bip84"] },
  { coin: "ETH (EVM Networks)", tabs: ["bip44"] },
  { coin: "Custom (SLIP-44 Coin Type)", tabs: ["bip44"], customCoin: 817 },
];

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

async function clickTab(page, tabId) {
  const href = `#${tabId}`;
  await page.locator(`a[href="${href}"]`).click();
  await page.waitForTimeout(400);
}

async function readSnapshot(page) {
  return page.evaluate(() => {
    const rows = [];
    const indexes = document.querySelectorAll(".index");
    const addresses = document.querySelectorAll(".address");
    const pubkeys = document.querySelectorAll(".pubkey");
    const privkeys = document.querySelectorAll(".privkey");
    for (let i = 0; i < Math.min(2, indexes.length); i++) {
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
      extendedPriv: g("#extended-priv-key"),
      extendedPub: g("#extended-pub-key"),
      accountXprv: g("#account-xprv-bip44"),
      accountXpub: g("#account-xpub-bip44"),
      bip49AccountXprv: g("#account-xprv-bip49"),
      bip49AccountXpub: g("#account-xpub-bip49"),
      bip84AccountXprv: g("#account-xprv-bip84"),
      bip84AccountXpub: g("#account-xpub-bip84"),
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
  await page.reload();
  await page.waitForSelector(".phrase");
  await page.waitForFunction(() => document.querySelector(".network")?.options.length >= 10);
  await page.locator(".phrase").fill(scenario.mnemonic);
  await page.locator(".passphrase").fill(scenario.passphrase);
  await page.waitForTimeout(500);

  for (const entry of COIN_TABS) {
    await selectCoin(page, entry.coin);
    if (entry.customCoin != null) {
      await page.locator("#custom-coin-id").fill(String(entry.customCoin));
      await page.evaluate(() => window.$("#custom-coin-id").trigger("change"));
      await page.waitForTimeout(800);
    }
    for (const tab of entry.tabs) {
      await clickTab(page, tab);
      if (tab === "bip32") {
        await page.locator("#bip32-path").fill("m/44'/0'/0'/0");
        await page.waitForTimeout(500);
      }
      cases.push({
        mnemonic: scenario.mnemonic,
        passphrase: scenario.passphrase,
        coin: entry.coin,
        tab,
        ...(await readSnapshot(page)),
      });
    }
  }
}

for (const vector of bip32Fixture.valid_vectors) {
  await page.reload();
  await page.waitForSelector(".phrase");
  await page.evaluate(() => {
    window.confirm = () => true;
  });
  await selectCoin(page, "BTC - Bitcoin");
  await clickTab(page, "bip32");
  await page.locator(".phrase").fill("");
  await page.locator(".passphrase").fill("");
  await page.locator("#seed").fill(vector.seed_hex);
  await page.waitForTimeout(1200);
  for (const step of vector.steps) {
    await page.locator("#bip32-path").fill(step.path);
    await page.waitForTimeout(400);
    cases.push({
      kind: "bip32-vector",
      vectorId: vector.id,
      path: step.path,
      expected: { xpub: step.xpub, xprv: step.xprv },
      coin: "BTC - Bitcoin",
      tab: "bip32",
      ...(await readSnapshot(page)),
    });
  }
}

const digest = createHash("sha256").update(JSON.stringify(cases)).digest("hex");
writeFileSync(
  outFile,
  `${JSON.stringify({ version: 1, capturedFrom: "eeaef36", caseCount: cases.length, sha256: digest, cases }, null, 2)}\n`,
);
console.log(`Wrote ${outFile} (${cases.length} cases, sha256=${digest.slice(0, 16)}…)`);
await browser.close();