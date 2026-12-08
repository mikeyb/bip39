import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { loadAppMnemonic } from "../helpers/load-app-mnemonic.js";
import { openApp, setPhrase, standalonePageUrl } from "../helpers/playwright-app.js";

type TrezorVectors = Record<string, Array<[string, string, string, string]>>;
const trezor: TrezorVectors = JSON.parse(
  readFileSync(
    path.join(path.dirname(fileURLToPath(import.meta.url)), "../fixtures/vectors/trezor-bip39-vectors.json"),
    "utf8",
  ),
);

const koreanZeroEntropy = trezor.korean?.[0];
const GOLDEN_MNEMONIC =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";

function toNfc(mnemonic: string): string {
  return mnemonic
    .split(/\s+/)
    .map((w) => w.normalize("NFC"))
    .join(" ");
}

function countHiddenWords(cardLines: string): number {
  return (cardLines.match(/\bXXXX\b/g) ?? []).length;
}

test.describe("phase A4 fixes", () => {
  test("NFC Korean mnemonic is accepted with #korean and matches Trezor seed", async ({ page }) => {
    if (!koreanZeroEntropy) {
      throw new Error("missing Korean Trezor vector");
    }
    const [, nfkdMnemonic] = koreanZeroEntropy;
    const nfcMnemonic = toNfc(nfkdMnemonic);
    expect(nfcMnemonic).not.toBe(nfkdMnemonic);
    const { Mnemonic } = loadAppMnemonic();
    const expectedSeed = new Mnemonic("korean").toSeed(nfcMnemonic, "");

    await page.goto(`${standalonePageUrl()}#korean`);
    await page.waitForSelector(".phrase");
    await setPhrase(page, nfcMnemonic);

    await expect(page.locator("#feedback")).toBeHidden();
    const seed = await page.locator("#seed").inputValue();
    expect(seed).toBe(expectedSeed);
  });

  test("split cards hide words on each card for a valid mnemonic", async ({ page }) => {
    await openApp(page);
    await setPhrase(page, GOLDEN_MNEMONIC);
    await page.locator(".showSplitMnemonic").check();
    const cards = await page.locator(".phraseSplit").inputValue();
    expect(countHiddenWords(cards)).toBe(12);
    await expect(page.locator(".phraseSplitWarn")).not.toHaveText(/failed/i);
  });
});