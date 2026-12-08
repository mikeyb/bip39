import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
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

async function waitForNonEmptySeed(page: import("@playwright/test").Page): Promise<string> {
  await expect
    .poll(async () => page.locator("#seed").inputValue(), { timeout: 8_000 })
    .not.toBe("");
  return page.locator("#seed").inputValue();
}

test.describe("phase A4 fixes", () => {
  test("NFC Korean mnemonic is accepted with #korean and matches NFKD seed in the app", async ({
    page,
  }) => {
    if (!koreanZeroEntropy) {
      throw new Error("missing Korean Trezor vector");
    }
    const [, nfkdMnemonic] = koreanZeroEntropy;
    const nfcMnemonic = toNfc(nfkdMnemonic);

    await page.goto(`${standalonePageUrl()}#korean`);
    await page.waitForSelector(".phrase");

    await setPhrase(page, nfkdMnemonic);
    const seedNfkd = await waitForNonEmptySeed(page);

    if (nfcMnemonic === nfkdMnemonic) {
      test.skip(true, "ICU builds NFC identical to fixture NFKD; covered by unit NFC tests");
    }

    await page.locator(".phrase").fill("");
    await page.waitForTimeout(500);
    await setPhrase(page, nfcMnemonic);

    await expect(page.locator("#feedback")).toBeHidden();
    await expect
      .poll(async () => page.locator("#seed").inputValue(), { timeout: 8_000 })
      .toBe(seedNfkd);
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