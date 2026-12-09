import { expect, test } from "@playwright/test";
import { GOLDEN_MNEMONIC, openApp, readAddressRows, selectCoin } from "../helpers/playwright-app.js";

const BIP38_COINS = [
  {
    coin: "LTC - Litecoin",
    expectedAddress: "LSFmGJugHwcwq6N6sWGJ1oJFZomSLWh9Va",
    expectedPath: "m/44'/2'/0'/0/0",
  },
  {
    coin: "LTCt - Litecoin Testnet",
    expectedAddress: "mmaEXSEzQ9yFhTmSJT7VAFnSWdDUD4iKQ3",
    expectedPath: "m/44'/1'/0'/0/0",
  },
  {
    coin: "DOGE - Dogecoin",
    expectedAddress: "DDKHC5VfJ36c9BhX8YP3X4nQ7GDxUZZWP8",
    expectedPath: "m/44'/3'/0'/0/0",
  },
  {
    coin: "BCH - Bitcoin Cash",
    expectedAddress: "bitcoincash:qrenm4jcqsvkwvu5ud7zmfngd4hptkepaurqppkc5c",
    expectedPath: "m/44'/145'/0'/0/0",
  },
  {
    coin: "XRP - Ripple",
    expectedAddress: "rEj4Uxi3b2wcUQfCCofJsSvAt2mEj2WAwL",
    expectedPath: "m/44'/144'/0'/0/0",
  },
] as const;

const BIP38_SEGWIT_CASES = [
  {
    coin: "BTC - Bitcoin",
    tab: "#bip49",
    expectedPath: "m/49'/0'/0'/0/0",
    expectedAddress: "37VucYSaXLCAsxYyAPfbSi9eh4iEcbShgf",
  },
  {
    coin: "BTC - Bitcoin",
    tab: "#bip84",
    expectedPath: "m/84'/0'/0'/0/0",
    expectedAddress: "bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu",
  },
  {
    coin: "BTC - Bitcoin Testnet",
    tab: "#bip49",
    expectedPath: "m/49'/1'/0'/0/0",
    expectedAddress: "2Mww8dCYPUpKHofjgcXcBCEGmniw9CoaiD2",
  },
  {
    coin: "BTC - Bitcoin Testnet",
    tab: "#bip84",
    expectedPath: "m/84'/1'/0'/0/0",
    expectedAddress: "tb1q6rz28mcfaxtmd6v789l9rrlrusdprr9pqcpvkl",
  },
  {
    coin: "BTC - Bitcoin RegTest",
    tab: "#bip49",
    expectedPath: "m/49'/1'/0'/0/0",
    expectedAddress: "2Mww8dCYPUpKHofjgcXcBCEGmniw9CoaiD2",
  },
  {
    coin: "BTC - Bitcoin RegTest",
    tab: "#bip84",
    expectedPath: "m/84'/1'/0'/0/0",
    expectedAddress: "bcrt1q6rz28mcfaxtmd6v789l9rrlrusdprr9pz3cppk",
  },
  {
    coin: "LTC - Litecoin",
    tab: "#bip49",
    expectedPath: "m/49'/2'/0'/0/0",
    expectedAddress: "M7wtsL7wSHDBJVMWWhtQfTMSYYkyooAAXM",
  },
  {
    coin: "LTC - Litecoin",
    tab: "#bip84",
    expectedPath: "m/84'/2'/0'/0/0",
    expectedAddress: "ltc1qjmxnz78nmc8nq77wuxh25n2es7rzm5c2rkk4wh",
  },
  {
    coin: "LTCt - Litecoin Testnet",
    tab: "#bip49",
    expectedPath: "m/49'/1'/0'/0/0",
    expectedAddress: "2Mww8dCYPUpKHofjgcXcBCEGmniw9CoaiD2",
  },
  {
    coin: "LTCt - Litecoin Testnet",
    tab: "#bip84",
    expectedPath: "m/84'/1'/0'/0/0",
    expectedAddress: "tb1q6rz28mcfaxtmd6v789l9rrlrusdprr9pqcpvkl",
  },
] as const;

function trackPageErrors(page: import("@playwright/test").Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  return errors;
}

/** Coin change + tab switch in one turn so BIP38 BIP44 work does not block tab clicks. */
async function selectCoinAndTab(
  page: import("@playwright/test").Page,
  coin: string,
  tabHref: string,
): Promise<void> {
  await page.evaluate(
    ({ coinLabel, tab }) => {
      const select = document.querySelector<HTMLSelectElement>(".network");
      const opt = Array.from(select?.options ?? []).find((o) => o.text === coinLabel);
      if (!opt) throw new Error(`missing coin ${coinLabel}`);
      select!.value = opt.value;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).$(".network").trigger("change");
      const tabEl = document.querySelector<HTMLAnchorElement>(`a[href="${tab}"]`);
      if (!tabEl) throw new Error(`missing tab ${tab}`);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const w = window as any;
      if (w.$) {
        w.$(`a[href="${tab}"]`).tab("show");
      } else {
        tabEl.click();
      }
    },
    { coinLabel: coin, tab: tabHref },
  );
  await page.waitForTimeout(400);
}

test.describe("BIP38 row address uses uncompressed pubkey", () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
    await page.locator(".phrase").fill(GOLDEN_MNEMONIC);
    await page.waitForTimeout(500);
    await page.locator(".use-bip38").check();
    await page.waitForTimeout(300);
  });

  for (const entry of BIP38_COINS) {
    test(entry.coin, async ({ page }) => {
      const pageErrors = trackPageErrors(page);
      await selectCoin(page, entry.coin);
      await page.waitForTimeout(4000);
      const rows = await readAddressRows(page, 1);
      expect(rows.length).toBeGreaterThan(0);
      expect(rows[0]?.index).toBe(entry.expectedPath);
      expect(rows[0]?.address).toBe(entry.expectedAddress);
      expect(pageErrors).toEqual([]);
    });
  }
});

test.describe("BIP38 segwit tabs use compressed pubkey for row addresses", () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
    await page.locator(".phrase").fill(GOLDEN_MNEMONIC);
    await page.waitForTimeout(500);
    await page.locator(".use-bip38").check();
    await page.waitForTimeout(300);
  });

  for (const entry of BIP38_SEGWIT_CASES) {
    test(`${entry.coin} ${entry.tab}`, async ({ page }) => {
      const pageErrors = trackPageErrors(page);
      await selectCoinAndTab(page, entry.coin, entry.tab);
      await expect(page.locator(`${entry.tab} .unavailable`)).toBeHidden();
      await page.locator(".index").first().waitFor({ timeout: 120_000 });
      const rows = await readAddressRows(page, 1);
      expect(rows.length).toBeGreaterThan(0);
      expect(rows[0]?.index).toBe(entry.expectedPath);
      expect(rows[0]?.address).toBe(entry.expectedAddress);
      expect(pageErrors).toEqual([]);
    });
  }
});