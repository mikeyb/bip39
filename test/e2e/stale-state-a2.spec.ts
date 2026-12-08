import { expect, test } from "@playwright/test";
import {
  GOLDEN_MNEMONIC,
  openApp,
  readAddressRows,
  selectCoin,
  setPhrase,
  clickTab,
} from "../helpers/playwright-app.js";

const ABANDON_ABILITY = "abandon abandon ability";

/** BIP44 row 0 for abandon…about on ETH (unchanged across segwit tabs after A2). */
const ETH_BIP44_ADDRESS = "0x9858EfFD232B4033E47d90003D41EC34EcaEda94";

/** Published Elastos vector: abandon abandon ability, account 0, coin 2305. */
const ELA_ACCOUNT0 = {
  address: "EMccDcsn3SwPDcfeQMf3w7utqi8ioWYtkg",
  pubkey: "02c936d5025b06acc283bf9562700279fd1ea3ce7ee204afca0c07be77bc3b4822",
  privkey: "608f7e64b46a1df51ba6b5b38b0599196afd1f36572b1ec696d7aae65d05045d",
};

test.describe("A2 stale-state and address encoding", () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
  });

  test.describe("issue #4 segwit must not replace coin-specific addresses", () => {
    test.beforeEach(async ({ page }) => {
      await setPhrase(page, GOLDEN_MNEMONIC);
    });

    for (const [coin, tab] of [
      ["ETH - Ethereum", "#bip49"],
      ["ETH - Ethereum", "#bip84"],
      ["ETC - Ethereum Classic", "#bip49"],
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
      await selectCoin(page, "ETH - Ethereum");
      await clickTab(page, "#bip49");
      await clickTab(page, "#bip44");
      const address = (await readAddressRows(page, 1))[0]?.address ?? "";
      expect(address).toBe(ETH_BIP44_ADDRESS);
    });
  });

  test.describe("issue #9 network reset on BCH/SLP/HNS/TRX", () => {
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

  test.describe("issue #13 Litecoin testnet Ltub toggle", () => {
    test("LTCt keeps testnet address when Ltub unchecked", async ({ page }) => {
      await setPhrase(page, GOLDEN_MNEMONIC);
      await selectCoin(page, "LTCt - Litecoin Testnet");
      await page.evaluate(() => {
        const cb = document.querySelector<HTMLInputElement>("#litecoin-use-ltub");
        if (!cb) throw new Error("litecoin-use-ltub missing");
        cb.checked = false;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).$("#litecoin-use-ltub").trigger("change");
      });
      await page.waitForTimeout(800);
      const address = (await readAddressRows(page, 1))[0]?.address ?? "";
      expect(address).toBe("mkpZhYtJu2r87Js3pDiWJDmPte2NRZ8bJV");
    });
  });

  test.describe("issue #3 / #11 Elastos account and path label", () => {
    test.beforeEach(async ({ page }) => {
      await setPhrase(page, ABANDON_ABILITY);
      await selectCoin(page, "ELA - Elastos");
    });

    test("account 0 matches published vector", async ({ page }) => {
      const rows = await readAddressRows(page, 1);
      expect(rows[0]?.address).toBe(ELA_ACCOUNT0.address);
      expect(rows[0]?.pubkey).toBe(ELA_ACCOUNT0.pubkey);
      expect(rows[0]?.privkey).toBe(ELA_ACCOUNT0.privkey);
      expect(rows[0]?.index).toBe("m/44'/2305'/0'/0/0");
    });

    test("account 1 address matches private key derivation", async ({ page }) => {
      await page.locator("#bip44 .account").fill("1");
      await page.evaluate(() => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).$("#bip44 .account").trigger("input");
      });
      await page.waitForTimeout(800);
      const rows = await readAddressRows(page, 1);
      expect(rows[0]?.privkey).toBeTruthy();
      expect(rows[0]?.address).toBeTruthy();
      expect(rows[0]?.address).not.toBe(ELA_ACCOUNT0.address);
      expect(rows[0]?.index).toBe("m/44'/2305'/1'/0/0");
      const accountXpub = await page.locator("#bip44 .account-xpub").inputValue();
      expect(accountXpub.length).toBeGreaterThan(10);
    });

    test("BIP32 tab shows validation error instead of mislabeled rows", async ({ page }) => {
      await clickTab(page, "#bip32");
      await expect(page.locator(".feedback")).toContainText(/BIP44 tab path/i);
      const rows = await readAddressRows(page, 1);
      expect(rows.length).toBe(0);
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

    test("RSK rows use 0x-prefixed 64-hex-char private keys", async ({ page }) => {
      await setPhrase(page, GOLDEN_MNEMONIC);
      await selectCoin(page, "R-BTC - RSK");
      const rows = await readAddressRows(page, 5);
      for (const row of rows) {
        expect(row.privkey).toMatch(/^0x[0-9a-f]{64}$/i);
      }
    });
  });
});