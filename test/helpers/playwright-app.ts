import type { Page } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export function standalonePageUrl(): string {
  const html = path.join(repoRoot, "bip39-standalone.html");
  return `file://${html}`;
}

export const GOLDEN_MNEMONIC =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";

export const KEEP_LIST_COINS = [
  "BTC - Bitcoin",
  "BTC - Bitcoin Testnet",
  "BTC - Bitcoin RegTest",
  "ETH (EVM Networks)",
  "LTC - Litecoin",
  "LTCt - Litecoin Testnet",
  "DOGE - Dogecoin",
  "BCH - Bitcoin Cash",
  "XRP - Ripple",
  "XLM - Stellar",
  "ATOM - Cosmos Hub",
  "TRX - Tron",
] as const;

/** Reset in-page PBKDF2 to the default (guards against order-dependent global state). */
export async function ensurePbkdf2Rounds2048(page: Page): Promise<void> {
  await page.evaluate(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    if (typeof w.PBKDF2_ROUNDS !== "undefined") {
      w.PBKDF2_ROUNDS = 2048;
    }
    const select = document.querySelector<HTMLSelectElement>(".pbkdf2-rounds");
    if (select) {
      select.value = "2048";
      if (w.$) {
        w.$(".pbkdf2-rounds").trigger("change");
      }
    }
  });
}

export async function openApp(page: Page): Promise<void> {
  await page.goto(standalonePageUrl());
  await page.waitForSelector(".phrase");
  await ensurePbkdf2Rounds2048(page);
  await page.waitForFunction(() => {
    const select = document.querySelector<HTMLSelectElement>(".network");
    return select && select.options.length >= 13;
  });
}

export async function setPhrase(page: Page, phrase: string, passphrase = ""): Promise<void> {
  await page.locator(".phrase").fill(phrase);
  if (passphrase) {
    await page.locator(".passphrase").fill(passphrase);
  }
  await page.waitForTimeout(800);
}

export async function selectCoin(page: Page, coinLabel: string): Promise<void> {
  await page.evaluate((label) => {
    const select = document.querySelector<HTMLSelectElement>(".network");
    if (!select) throw new Error("network select missing");
    const opt = Array.from(select.options).find((o) => o.text === label);
    if (!opt) throw new Error(`coin not found: ${label}`);
    select.value = opt.value;
    // jQuery listens for change on .network
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    if (w.$) {
      w.$(".network").trigger("change");
    } else {
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }, coinLabel);
  await page.waitForTimeout(2500);
}

export async function clickTab(page: Page, tabHref: string): Promise<void> {
  await page.locator(`a[href="${tabHref}"]`).click();
  await page.waitForTimeout(400);
}

export async function readAddressRows(
  page: Page,
  limit: number,
): Promise<Array<{ index: string; address: string; pubkey: string; privkey: string }>> {
  return page.evaluate((n) => {
    const rows: Array<{ index: string; address: string; pubkey: string; privkey: string }> = [];
    const indexes = document.querySelectorAll<HTMLElement>(".index");
    const addresses = document.querySelectorAll<HTMLElement>(".address");
    const pubkeys = document.querySelectorAll<HTMLElement>(".pubkey");
    const privkeys = document.querySelectorAll<HTMLElement>(".privkey");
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

export async function readSeed(page: Page): Promise<string> {
  return page.locator("#seed").inputValue();
}

/** Hex is the default radio; picking another type first fires change and disables entropy autodetect. */
export async function selectHexadecimalEntropyType(page: Page): Promise<void> {
  await page.locator('input[name="entropy-type"][value="binary"]').click();
  await page.locator('input[name="entropy-type"][value="hexadecimal"]').click();
}