import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import {
  ensurePbkdf2Rounds2048,
  openApp,
  setPhrase,
  standalonePageUrl,
} from "../helpers/playwright-app.js";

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
const TREZOR_PASSPHRASE = "TREZOR";

function phraseWithNormalization(
  mnemonic: string,
  form: "NFC" | "NFD",
): string {
  return mnemonic
    .split(/\s+/)
    .map((w) => w.normalize(form))
    .join(" ");
}

function countHiddenWords(cardLines: string): number {
  return (cardLines.match(/\bXXXX\b/g) ?? []).length;
}

test.describe("phase A4 fixes", () => {
  test.describe.configure({ mode: "serial" });

  for (const form of ["NFC", "NFD"] as const) {
    test(`Korean ${form} mnemonic matches Trezor BIP39 seed (#korean)`, async ({ page }) => {
      if (!koreanZeroEntropy) {
        throw new Error("missing Korean Trezor vector");
      }
      const [, nfkdMnemonic, seedHex] = koreanZeroEntropy;
      const input = phraseWithNormalization(nfkdMnemonic, form);

      await page.goto(`${standalonePageUrl()}#korean`);
      await page.waitForSelector(".phrase");
      await ensurePbkdf2Rounds2048(page);
      await setPhrase(page, input, TREZOR_PASSPHRASE);

      await expect(page.locator(".feedback")).toBeHidden();
      await expect
        .poll(async () => page.locator("#seed").inputValue(), { timeout: 8_000 })
        .toBe(seedHex);
    });
  }

  test("split cards hide words on each card for a valid mnemonic", async ({ page }) => {
    await openApp(page);
    await setPhrase(page, GOLDEN_MNEMONIC);
    await page.locator(".showSplitMnemonic").check();
    const cards = await page.locator(".phraseSplit").inputValue();
    expect(countHiddenWords(cards)).toBe(12);
    await expect(page.locator(".phraseSplitWarn")).not.toHaveText(/failed/i);
  });
});