import { expect, test } from "@playwright/test";
import {
  GOLDEN_MNEMONIC,
  openApp,
  readAddressRows,
  selectCoin,
  setPhrase,
} from "../helpers/playwright-app.js";

const BTC_ROW0 = {
  index: "m/44'/0'/0'/0/0",
  address: "1LqBGSKuX5yYUonjxT5qGfpUsXKYYWeabA",
  pubkey: "03aaeb52dd7494c361049de67cc680e83ebcbbbdbeb13637d92cd845f70308af5e",
  privkey: "L4p2b9VAf8k5aUahF1JCJUzZkgNEAqLfq8DDdQiyAprQAKSbu8hf",
};

async function selectCustomSlip44(page: import("@playwright/test").Page, coinId: string): Promise<void> {
  await selectCoin(page, "Custom (SLIP-44 Coin Type)");
  await page.locator("#custom-coin-id").fill(coinId);
  await page.evaluate(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window as any).$("#custom-coin-id").trigger("change");
  });
  await page.waitForTimeout(2500);
}

test.describe("custom SLIP-44 coin type", () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
    await setPhrase(page, GOLDEN_MNEMONIC);
  });

  test("shows coin ID field, banner, and SLIP-44 registry link", async ({ page }) => {
    await selectCoin(page, "Custom (SLIP-44 Coin Type)");
    await expect(page.locator(".custom-coin-id-container")).toBeVisible();
    await expect(page.locator(".custom-slip44-banner")).toBeVisible();
    await expect(page.locator('a[href*="slip-0044.md"]')).toBeVisible();
  });

  test("coin type 0 matches Bitcoin path and keys but uses N/A address", async ({ page }) => {
    await selectCustomSlip44(page, "0");
    const rows = await readAddressRows(page, 1);
    expect(rows[0]?.index).toBe(BTC_ROW0.index);
    expect(rows[0]?.address).toBe("N/A");
    expect(rows[0]?.pubkey.startsWith(BTC_ROW0.pubkey)).toBe(true);
    expect(rows[0]?.privkey).toMatch(/^[0-9a-f]{64}$/);
    const accountXpub = await page.locator("#bip44 .account-xpub").inputValue();
    await selectCoin(page, "BTC - Bitcoin");
    const btcAccountXpub = await page.locator("#bip44 .account-xpub").inputValue();
    expect(accountXpub).toBe(btcAccountXpub);
  });

  test("rejects invalid coin IDs and clears address rows", async ({ page }) => {
    await selectCustomSlip44(page, "0x10");
    await expect(page.locator(".custom-coin-id-error")).toBeVisible();
    const rows = await readAddressRows(page, 1);
    expect(rows.length).toBe(0);

    await selectCustomSlip44(page, "2147483648");
    await expect(page.locator(".custom-coin-id-error")).toBeVisible();
    expect(await readAddressRows(page, 1)).toHaveLength(0);
  });

  test("BIP49 tab stays unavailable for custom coin", async ({ page }) => {
    await selectCustomSlip44(page, "60");
    await page.locator('a[href="#bip49"]').click();
    await page.waitForTimeout(400);
    await expect(page.locator("#bip49 .unavailable")).toBeVisible();
    expect(await readAddressRows(page, 1)).toHaveLength(0);
  });
});