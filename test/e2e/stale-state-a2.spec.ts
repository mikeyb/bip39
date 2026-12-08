import { expect, test } from "@playwright/test";
import {
  GOLDEN_MNEMONIC,
  openApp,
  readAddressRows,
  selectCoin,
  setPhrase,
  clickTab,
} from "../helpers/playwright-app.js";

/** BIP44 row 0 for abandon…about on ETH (unchanged across segwit tabs after A2). */
const ETH_BIP44_ADDRESS = "0x9858EfFD232B4033E47d90003D41EC34EcaEda94";

test.describe("A2 stale-state and address encoding", () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
  });

  test.describe("issue #4 segwit must not replace coin-specific addresses", () => {
    test.beforeEach(async ({ page }) => {
      await setPhrase(page, GOLDEN_MNEMONIC);
    });

    for (const [coin, tab] of [
      ["ETH (EVM Networks)", "#bip49"],
      ["ETH (EVM Networks)", "#bip84"],
      ["XRP - Ripple", "#bip84"],
      ["BCH - Bitcoin Cash", "#bip49"],
    ] as const) {
      test(`${coin} on ${tab} shows segwit unavailable (no bc1 address row)`, async ({ page }) => {
        await selectCoin(page, coin);
        await clickTab(page, tab);
        await expect(page.locator(`${tab} .unavailable`)).toBeVisible();
        const rows = await readAddressRows(page, 1);
        expect(rows.length).toBe(0);
      });
    }

    test("ETH BIP44 address unchanged when BIP49 tab clicked then back to BIP44", async ({
      page,
    }) => {
      await selectCoin(page, "ETH (EVM Networks)");
      await clickTab(page, "#bip49");
      await clickTab(page, "#bip44");
      const address = (await readAddressRows(page, 1))[0]?.address ?? "";
      expect(address).toBe(ETH_BIP44_ADDRESS);
    });
  });

  test.describe("issue #9 network reset on BCH/TRX", () => {
    test.beforeEach(async ({ page }) => {
      await setPhrase(page, GOLDEN_MNEMONIC);
    });

    test("BCH cashaddr after switching from DOGE", async ({ page }) => {
      await selectCoin(page, "DOGE - Dogecoin");
      await selectCoin(page, "BCH - Bitcoin Cash");
      const address = (await readAddressRows(page, 1))[0]?.address ?? "";
      expect(address).toMatch(/^bitcoincash:/);
    });

    test("TRX address after switching from LTC uses Tron encoding", async ({ page }) => {
      await selectCoin(page, "LTC - Litecoin");
      await selectCoin(page, "TRX - Tron");
      const address = (await readAddressRows(page, 1))[0]?.address ?? "";
      expect(address).toMatch(/^T[A-Za-z0-9]{33}$/);
    });
  });

  test.describe("issue #12 stale extended key on bad path", () => {
    test("Show more does not add rows after invalid derivation path", async ({ page }) => {
      await setPhrase(page, GOLDEN_MNEMONIC);
      await clickTab(page, "#bip32");
      await page.locator("#bip32-path").fill("m/invalid");
      await page.evaluate(() => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).$("#bip32-path").trigger("input");
      });
      await page.waitForTimeout(500);
      const before = await page.locator("tbody.addresses tr").count();
      await page.locator(".more").click();
      await page.waitForTimeout(300);
      const after = await page.locator("tbody.addresses tr").count();
      expect(after).toBe(before);
    });
  });

  test.describe("issue #17 padded private scalars", () => {
    test("TRX index 41 keeps leading zero in 64-char hex private key", async ({ page }) => {
      await setPhrase(page, GOLDEN_MNEMONIC);
      await selectCoin(page, "TRX - Tron");
      await page.locator(".more-rows-start-index").fill("41");
      await page.locator(".rows-to-add").fill("1");
      await page.locator(".more").click();
      await page.waitForTimeout(1000);
      const rows = await readAddressRows(page, 200);
      const row41 = rows.find((r) => r.index === "m/44'/195'/0'/0/41");
      expect(row41?.privkey).toBe(
        "0034c3528d87149bc402584e5dd7f752a60e47b97273f20e05af74f370274e10",
      );
    });
  });
});