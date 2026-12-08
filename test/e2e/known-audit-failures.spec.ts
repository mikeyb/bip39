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
 * github.com/mikeyb/bip39 issues #4, #9, #13 (#2 and #5 fixed in A1)
 */

const ETH_BIP44_ADDRESS = "0x9858EfFD232B4033E47d90003D41EC34EcaEda94";

async function firstAddressInTable(page: import("@playwright/test").Page): Promise<string> {
  return page.locator("tbody.addresses tr").first().locator("td.address").innerText();
}

test.describe("audit known bugs (expected failures)", () => {
  test.describe("with standard abandon mnemonic", () => {
    test.beforeEach(async ({ page }) => {
      await openApp(page);
      await setPhrase(page, GOLDEN_MNEMONIC);
    });

    test("#4 BIP49 tab must not replace ETH address with Bitcoin segwit", async ({ page }) => {
      await selectCoin(page, "ETH - Ethereum");
      const bip44Address = (await firstAddressInTable(page)).trim();
      expect(bip44Address).toBe(ETH_BIP44_ADDRESS);
      await clickTab(page, "#bip49");
      await expect(page.locator("#bip49 .unavailable")).toBeVisible();
      expect(await page.locator("tbody.addresses tr").count()).toBe(0);
    });

    test("#9 BCH address after LTC must use BCH not Litecoin network params", async ({ page }) => {
      await selectCoin(page, "LTC - Litecoin");
      await selectCoin(page, "BCH - Bitcoin Cash");
      const rows = await readAddressRows(page, 1);
      const address = rows[0]?.address ?? "";
      expect(address).toMatch(/^bitcoincash:/);
    });

    test("#13 Litecoin testnet Ltub checkbox must keep testnet addresses", async ({ page }) => {
      await selectCoin(page, "LTCt - Litecoin Testnet");
      await page.evaluate(() => {
        const cb = document.querySelector<HTMLInputElement>("#litecoin-use-ltub");
        if (!cb) throw new Error("litecoin-use-ltub missing");
        cb.checked = false;
        // bundled scripts shadow global Event; jQuery change matches user interaction.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).$("#litecoin-use-ltub").trigger("change");
      });
      const address = (await firstAddressInTable(page)).trim();
      expect(address).toBe("mkpZhYtJu2r87Js3pDiWJDmPte2NRZ8bJV");
    });
  });
});