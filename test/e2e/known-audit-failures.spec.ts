import { expect, test } from "@playwright/test";
import {
  GOLDEN_MNEMONIC,
  openApp,
  readAddressRows,
  selectCoin,
  setPhrase,
  clickTab,
} from "../helpers/playwright-app.js";

/**
 * These tests assert the *correct* behavior. They are expected to fail until the linked issue is fixed.
 * github.com/mikeyb/bip39 issues #2, #4, #5, #9, #13
 */

test.describe("audit known bugs (expected failures)", () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
    await setPhrase(page, GOLDEN_MNEMONIC);
  });

  test.fail("#2 custom PBKDF2 with empty custom field must not derive 1000-iteration seed", async ({
    page,
  }) => {
    await page.locator(".use-entropy").click();
    await page.locator(".pbkdf2-rounds").selectOption("custom");
    await page.locator("#pbkdf2-custom-input").fill("");
    await page.locator(".phrase").fill("");
    await page.locator(".phrase").fill(GOLDEN_MNEMONIC);
    await page.waitForTimeout(1000);
    const seed = await page.locator("#seed").inputValue();
    const expected2048 =
      "5eb00bbddcf069084889a8ab9155568165f5c0ccb342e3fe6b0461796c0529323dc83f140aaf0bc4bfe4b8679f0755a36a417ec64261e80dede060bf51cc7949";
    expect(seed).toBe(expected2048);
  });

  test.fail("#4 BIP49 tab must not replace ETH address with Bitcoin segwit", async ({ page }) => {
    await selectCoin(page, "ETH - Ethereum");
    await clickTab(page, "#bip49-tab");
    const rows = await readAddressRows(page, 1);
    expect(rows[0].address).toMatch(/^0x[0-9a-fA-F]{40}$/);
  });

  test.fail("#5 BIP85 index 0x10 must not be treated as index 0", async ({ page }) => {
    await page.locator(".showBip85").check();
    await page.locator("#bip85-application").selectOption("bip39");
    await page.locator("#bip85-mnemonic-length").selectOption("12");
    await page.locator("#bip85-index").fill("0x10");
    await page.waitForTimeout(500);
    const out = await page.locator("#bip85Field").inputValue();
    await page.locator("#bip85-index").fill("16");
    await page.waitForTimeout(500);
    const correct = await page.locator("#bip85Field").inputValue();
    expect(out).toBe(correct);
  });

  test.fail("#9 BCH address after LTC must use BCH not Litecoin network params", async ({ page }) => {
    await selectCoin(page, "LTC - Litecoin");
    await page.waitForTimeout(600);
    await selectCoin(page, "BCH - Bitcoin Cash");
    const rows = await readAddressRows(page, 1);
    expect(rows[0].address).toMatch(/^bitcoincash:/);
  });

  test.fail("#13 Litecoin testnet prefix checkbox must derive testnet addresses", async ({ page }) => {
    await selectCoin(page, "LTC - Litecoin");
    await page.evaluate(() => {
      const cb = document.querySelector<HTMLInputElement>("#litecoin-use-ltub");
      if (cb) {
        cb.checked = false;
        cb.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
    await page.waitForTimeout(800);
    const rows = await readAddressRows(page, 1);
    expect(rows[0].address).toBe("mkpZhYtJu2r87Js3pDiWJDmPte2NRZ8bJV");
  });
});