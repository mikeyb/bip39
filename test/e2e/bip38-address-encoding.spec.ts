import { expect, test } from "@playwright/test";
import { GOLDEN_MNEMONIC, openApp, readAddressRows } from "../helpers/playwright-app.js";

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
      await page.evaluate((coin) => {
        const select = document.querySelector<HTMLSelectElement>(".network");
        const opt = Array.from(select?.options ?? []).find((o) => o.text === coin);
        if (!opt) throw new Error(`missing coin ${coin}`);
        select!.value = opt.value;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).$(".network").trigger("change");
      }, entry.coin);
      await page.waitForTimeout(4000);
      const rows = await readAddressRows(page, 1);
      expect(rows[0]?.index).toBe(entry.expectedPath);
      expect(rows[0]?.address).toBe(entry.expectedAddress);
    });
  }
});