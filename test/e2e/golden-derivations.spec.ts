import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import {
  GOLDEN_MNEMONIC,
  KEEP_LIST_COINS,
  openApp,
  readAddressRows,
  selectCoin,
  setPhrase,
} from "../helpers/playwright-app.js";

const goldenPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../fixtures/golden-v0.5.6.json",
);

type GoldenFile = {
  mnemonic: string;
  passphrase: string;
  rowLimit: number;
  coins: Record<string, Array<{ index: string; address: string; pubkey: string; privkey: string }>>;
};

const golden: GoldenFile = JSON.parse(readFileSync(goldenPath, "utf8"));

test.describe("golden snapshot v0.5.6 (BIP44 tab)", () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page);
    await setPhrase(page, golden.mnemonic, golden.passphrase);
  });

  for (const coin of KEEP_LIST_COINS) {
    test(`coin ${coin} matches golden rows`, async ({ page }) => {
      await selectCoin(page, coin);
      const rows = await readAddressRows(page, golden.rowLimit);
      expect(rows).toEqual(golden.coins[coin]);
    });
  }
});

test("seed field matches for standard abandon mnemonic (empty passphrase)", async ({ page }) => {
  await openApp(page);
  await setPhrase(page, GOLDEN_MNEMONIC);
  const seed = await page.locator("#seed").inputValue();
  expect(seed).toBe(
    "5eb00bbddcf069084889a8ab9155568165f5c453ccb85e70811aaed6f6da5fc19a5ac40b389cd370d086206dec8aa6c43daea6690f20ad3d8d48b2d2ce9e38e4",
  );
});