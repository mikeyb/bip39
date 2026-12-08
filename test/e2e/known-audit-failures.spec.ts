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

/** BIP39 test-vector entropy for the abandon…about mnemonic (editable path when entropy panel is open). */
const ABANDON_ENTROPY_HEX = "00000000000000000000000000000000";

async function firstAddressInTable(page: import("@playwright/test").Page): Promise<string> {
  return page.locator("tbody.addresses tr").first().locator("td.address").innerText();
}

test.describe("audit known bugs (expected failures)", () => {
  test.fail(
    "#2 custom PBKDF2 with empty custom field must use 2048-round seed for hex zero entropy",
    async ({ page }) => {
      await openApp(page);
      await page.locator(".use-entropy").click();
      // User intent: 32-byte hex entropy (BIP39 test vector), not binary string "000…0".
      await page.locator('input[name="entropy-type"][value="hexadecimal"]').check();
      await page.locator(".pbkdf2-rounds").selectOption("custom");
      await page.locator("#pbkdf2-custom-input").fill("");
      await page.locator("#entropy").fill(ABANDON_ENTROPY_HEX);
      await expect
        .poll(() => page.locator("#phrase").inputValue(), { timeout: 3_000 })
        .toMatch(/\S/);
      const phrase = await page.locator("#phrase").inputValue();
      const seed = await page.locator("#seed").inputValue();
      expect(phrase).toBe(GOLDEN_MNEMONIC);
      expect(seed).toBe(STANDARD_BIP39_SEED_2048);
    },
  );

  test.describe("with standard abandon mnemonic", () => {
    test.beforeEach(async ({ page }) => {
      await openApp(page);
      await setPhrase(page, GOLDEN_MNEMONIC);
    });

    test.fail("#4 BIP49 tab must not replace ETH address with Bitcoin segwit", async ({ page }) => {
      await selectCoin(page, "ETH - Ethereum");
      await clickTab(page, "#bip49");
      const bip49Address = (await firstAddressInTable(page)).trim();
      expect(bip49Address).toBe(ETH_BIP44_ADDRESS);
    });

    test.fail(
      "#5 BIP85 index 0x10 must be rejected and clear output (not index 0)",
      async ({ page }) => {
        await page.locator(".showBip85").check();
        await page.locator("#bip85-application").selectOption("bip39");
        await page.locator("#bip85-mnemonic-length").selectOption("12");
        await page.locator("#bip85-index").fill("0x10");
        // calcBip85 runs synchronously on input; settle after the handler runs.
        await page.evaluate(
          () =>
            new Promise<void>((resolve) => {
              requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
            }),
        );
        const out = await page.locator("#bip85Field").inputValue();
        expect(out).toBe("");
      },
    );

    test.fail("#9 BCH address after LTC must use BCH not Litecoin network params", async ({ page }) => {
      await selectCoin(page, "LTC - Litecoin");
      await selectCoin(page, "BCH - Bitcoin Cash");
      const rows = await readAddressRows(page, 1);
      const address = rows[0]?.address ?? "";
      expect(address).toMatch(/^bitcoincash:/);
    });

    test.fail("#13 Litecoin testnet Ltub checkbox must keep testnet addresses", async ({ page }) => {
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