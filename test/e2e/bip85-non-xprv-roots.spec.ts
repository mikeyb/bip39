import { expect, test } from "@playwright/test";
import {
  clickTab,
  openApp,
  selectCoin,
  setPhrase,
} from "../helpers/playwright-app.js";

const legacy = {
  mnemonic:
    "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about",
  cases: [
    {
      id: "bip49_yprv",
      coin: "BTC - Bitcoin",
      tabHref: "#bip49",
      rootPrefix: "yprv",
      mnemonic: "prosper short ramp prepare exchange stove life snack client enough purpose fold",
    },
    {
      id: "bip84_zprv",
      coin: "BTC - Bitcoin",
      tabHref: "#bip84",
      rootPrefix: "zprv",
      mnemonic: "prosper short ramp prepare exchange stove life snack client enough purpose fold",
    },
    {
      id: "testnet_vprv",
      coin: "BTC - Bitcoin Testnet",
      tabHref: "#bip84",
      rootPrefix: "vprv",
      mnemonic: "prosper short ramp prepare exchange stove life snack client enough purpose fold",
    },
    {
      id: "ltc_ltub",
      coin: "LTC - Litecoin",
      tabHref: "#bip44",
      rootPrefix: "Ltpv",
      mnemonic: "prosper short ramp prepare exchange stove life snack client enough purpose fold",
    },
    {
      id: "doge",
      coin: "DOGE - Dogecoin",
      tabHref: "#bip44",
      rootPrefix: "dgpv",
      mnemonic: "prosper short ramp prepare exchange stove life snack client enough purpose fold",
    },
  ],
} as const;

test.describe("BIP85 on non-xprv roots (v0.5.6-legacy parity)", () => {
  for (const c of legacy.cases) {
    test(`${c.id}: derived mnemonic matches legacy`, async ({ page }) => {
      await openApp(page);
      await setPhrase(page, legacy.mnemonic);
      await selectCoin(page, c.coin);
      await clickTab(page, c.tabHref);
      await page.waitForTimeout(800);

      const rootKey = await page.locator("#root-key").inputValue();
      expect(rootKey.startsWith(c.rootPrefix)).toBe(true);

      await page.locator(".showBip85").check();
      await page.locator("#bip85-index").fill("0");
      await page.waitForTimeout(500);

      await expect(page.locator("#bip85Field")).toHaveValue(c.mnemonic);
      await expect(page.locator(".feedback")).toBeHidden();
    });
  }
});