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

const STANDARD_BIP39_SEED_2048 =
  "5eb00bbddcf069084889a8ab9155568165f5c453ccb85e70811aaed6f6da5fc19a5ac40b389cd370d086206dec8aa6c43daea6690f20ad3d8d48b2d2ce9e38e4";

const ETH_BIP44_ADDRESS = "0x9858EfFD232B4033E47d90003D41EC34EcaEda94";

test.describe("audit known bugs (expected failures)", () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
    await setPhrase(page, GOLDEN_MNEMONIC);
  });

  test.fail("#2 custom PBKDF2 with empty custom field must use 2048-round seed", async ({ page }) => {
    await page.locator(".use-entropy").click();
    await page.locator(".pbkdf2-rounds").selectOption("custom");
    await page.locator("#pbkdf2-custom-input").fill("");
    await page.locator(".phrase").fill("");
    await page.locator(".phrase").fill(GOLDEN_MNEMONIC);
    await page.waitForTimeout(1000);
    const seed = await page.locator("#seed").inputValue();
    expect(seed).toBe(STANDARD_BIP39_SEED_2048);
  });

  test.fail("#4 BIP49 tab must not replace ETH address with Bitcoin segwit", async ({ page }) => {
    await selectCoin(page, "ETH - Ethereum");
    const bip44 = (await readAddressRows(page, 1))[0].address;
    expect(bip44).toBe(ETH_BIP44_ADDRESS);
    await clickTab(page, "#bip49");
    const bip49Address = await page.locator("#bip49 .address").first().innerText();
    expect(bip49Address.trim()).toBe(ETH_BIP44_ADDRESS);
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
    expect(out).not.toBe(
      await (async () => {
        await page.locator("#bip85-index").fill("0");
        await page.waitForTimeout(500);
        return page.locator("#bip85Field").inputValue();
      })(),
    );
  });

  test.fail("#9 BCH address after LTC must use BCH not Litecoin network params", async ({ page }) => {
    await selectCoin(page, "LTC - Litecoin");
    await page.waitForTimeout(600);
    await selectCoin(page, "BCH - Bitcoin Cash");
    const rows = await readAddressRows(page, 1);
    expect(rows[0].address).toMatch(/^bitcoincash:/);
  });

  test.fail("#13 Litecoin testnet Ltub checkbox must keep testnet addresses", async ({ page }) => {
    await selectCoin(page, "LTCt - Litecoin Testnet");
    await page.evaluate(() => {
      const cb = document.querySelector<HTMLInputElement>("#litecoin-use-ltub");
      if (!cb) throw new Error("litecoin-use-ltub missing");
      cb.checked = false;
      cb.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await page.waitForTimeout(800);
    const rows = await readAddressRows(page, 1);
    expect(rows[0].address).toBe("mkpZhYtJu2r87Js3pDiWJDmPte2NRZ8bJV");
  });
});