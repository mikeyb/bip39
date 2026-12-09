import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { decode as wifDecode, encode as wifEncode } from "wif";
import { bip38 } from "../../src/mnemonic/bip38-app.mjs";
import { openApp, readAddressRows, selectCoin } from "../helpers/playwright-app.js";

const corrected = JSON.parse(
  readFileSync(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../fixtures/bip38-bip85-parity-bip38-corrected.json"),
    "utf8",
  ),
) as {
  bip38Password: string;
  cases: Array<{ coin: string; rowWif: string; encrypted: string }>;
};

const MNEMONIC =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const BIP38_PASSWORD = corrected.bip38Password;

test.describe("BIP38 UI ciphertext decrypts to derived row WIF", () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
    await page.locator(".phrase").fill(MNEMONIC);
    await page.waitForTimeout(400);
    await page.locator(".use-bip38").check();
    await page.locator(".bip38-password").fill(BIP38_PASSWORD);
    await page.waitForTimeout(200);
  });

  for (const row of corrected.cases) {
    test(row.coin, async ({ page }) => {
      await selectCoin(page, row.coin);
      await page.locator(".index").first().waitFor({ timeout: 120_000 });
      const rows = await readAddressRows(page, 1);
      expect(rows[0]?.privkey).toMatch(/^6P/);
      const decrypted = bip38.decrypt(rows[0]!.privkey, BIP38_PASSWORD);
      const wif = wifEncode({
        version: wifDecode(row.rowWif).version,
        privateKey: Buffer.from(decrypted.privateKey),
        compressed: false,
      });
      expect(wif).toBe(row.rowWif);
      expect(rows[0]?.privkey).toBe(row.encrypted);
    });
  }
});