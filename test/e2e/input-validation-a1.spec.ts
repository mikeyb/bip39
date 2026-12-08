import { expect, test } from "@playwright/test";
import {
  GOLDEN_MNEMONIC,
  openApp,
  selectHexadecimalEntropyType,
  setPhrase,
} from "../helpers/playwright-app.js";
import { loadAppMnemonic } from "../helpers/load-app-mnemonic.js";

const STANDARD_BIP39_SEED_2048 =
  "5eb00bbddcf069084889a8ab9155568165f5c453ccb85e70811aaed6f6da5fc19a5ac40b389cd370d086206dec8aa6c43daea6690f20ad3d8d48b2d2ce9e38e4";

const ABANDON_ENTROPY_HEX = "00000000000000000000000000000000";

function abandonSeedWithRounds(rounds: number): string {
  const { Mnemonic, setPbkdf2Rounds } = loadAppMnemonic();
  setPbkdf2Rounds(rounds);
  try {
    const m = new Mnemonic("english");
    return m.toSeed(
      "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about",
    );
  } finally {
    setPbkdf2Rounds(2048);
  }
}

async function setCustomPbkdf2Rounds(page: import("@playwright/test").Page, value: string) {
  await page.locator(".use-entropy").click();
  await selectHexadecimalEntropyType(page);
  await page.locator(".pbkdf2-rounds").selectOption("custom");
  await page.evaluate((v) => {
    const input = document.querySelector<HTMLInputElement>("#pbkdf2-custom-input");
    if (!input) throw new Error("pbkdf2 custom input missing");
    input.value = v;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    if (w.$) {
      w.$("#pbkdf2-custom-input").trigger("input");
    } else {
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }, value);
}

test.describe("A1 input validation regressions", () => {
  test("PBKDF2 custom blank uses 2048-round seed", async ({ page }) => {
    await openApp(page);
    await setCustomPbkdf2Rounds(page, "");
    await page.locator("#entropy").fill(ABANDON_ENTROPY_HEX);
    await expect
      .poll(() => page.locator("#phrase").inputValue(), { timeout: 3_000 })
      .toBe(GOLDEN_MNEMONIC);
    expect(await page.locator("#seed").inputValue()).toBe(STANDARD_BIP39_SEED_2048);
  });

  for (const bad of ["0", "00", "abc"]) {
    test(`PBKDF2 custom ${bad} rejects derivation`, async ({ page }) => {
      await openApp(page);
      await setPhrase(page, GOLDEN_MNEMONIC);
      await page.locator(".use-entropy").click();
      await page.locator(".pbkdf2-rounds").selectOption("custom");
      await page.locator("#pbkdf2-custom-input").fill(bad);
      await page.evaluate(() => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).$("#pbkdf2-custom-input").trigger("input");
      });
      await expect.poll(() => page.locator("#seed").inputValue()).toBe("");
      await expect(page.locator(".feedback")).toContainText("PBKDF2 rounds must be a positive integer");
    });
  }

  test("PBKDF2 custom 5000 matches expected seed", async ({ page }) => {
    await openApp(page);
    await setCustomPbkdf2Rounds(page, "5000");
    await page.locator("#entropy").fill(ABANDON_ENTROPY_HEX);
    await expect
      .poll(() => page.locator("#phrase").inputValue(), { timeout: 3_000 })
      .toBe(GOLDEN_MNEMONIC);
    const expected = abandonSeedWithRounds(5000);
    expect(await page.locator("#seed").inputValue()).toBe(expected);
  });

  test("PBKDF2 custom 5000 survives mnemonic language switch", async ({ page }) => {
    await openApp(page);
    await setCustomPbkdf2Rounds(page, "5000");
    await page.locator("#entropy").fill(ABANDON_ENTROPY_HEX);
    await expect
      .poll(() => page.locator("#phrase").inputValue(), { timeout: 3_000 })
      .toBe(GOLDEN_MNEMONIC);
    const expectedEnglish = abandonSeedWithRounds(5000);
    expect(await page.locator("#seed").inputValue()).toBe(expectedEnglish);

    await page.locator('a[href="#japanese"]').click();
    await page.waitForTimeout(800);
    const seedJa = await page.locator("#seed").inputValue();
    expect(seedJa).not.toBe("");
    expect(seedJa).not.toBe(STANDARD_BIP39_SEED_2048);
    expect(seedJa.length).toBe(128);

    await page.locator('a[href="#english"]').click();
    await page.waitForTimeout(800);
    expect(await page.locator("#seed").inputValue()).toBe(expectedEnglish);
  });

  test.describe("derivation path validation", () => {
    test.beforeEach(async ({ page }) => {
      await openApp(page);
      await setPhrase(page, GOLDEN_MNEMONIC);
      await page.locator('a[href="#bip32"]').click();
    });

    for (const path of ["m/44'//0", "m/0'/1/", "m/2147483648", "m/2147483648'"]) {
      test(`rejects path ${path}`, async ({ page }) => {
        await page.locator("#bip32-path").fill(path);
        await page.waitForTimeout(500);
        await expect(page.locator(".feedback")).toBeVisible();
        expect(await page.locator("tbody.addresses tr").count()).toBe(0);
      });
    }
  });

  test.describe("BIP85 strict decimal index", () => {
    test.beforeEach(async ({ page }) => {
      await openApp(page);
      await setPhrase(page, GOLDEN_MNEMONIC);
      await page.locator(".showBip85").check();
    });

    for (const bad of ["0x10", "1.5", "32abc"]) {
      test(`rejects BIP85 index ${bad}`, async ({ page }) => {
        await page.locator("#bip85-index").fill(bad);
        await page.evaluate(
          () =>
            new Promise<void>((resolve) => {
              requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
            }),
        );
        expect(await page.locator("#bip85Field").inputValue()).toBe("");
        if (bad === "0x10") {
          expect(await page.locator("#bip85-index").inputValue()).toBe("");
        }
        await expect(page.locator(".feedback")).toContainText("BIP85");
      });
    }
  });

  test("entropy with no usable symbols clears stale mnemonic", async ({ page }) => {
    await openApp(page);
    await page.locator(".use-entropy").click();
    await selectHexadecimalEntropyType(page);
    await page.locator("#entropy").fill(ABANDON_ENTROPY_HEX);
    await expect.poll(() => page.locator("#phrase").inputValue(), { timeout: 3_000 }).not.toBe("");
    await page.locator("#entropy").fill("zzzz");
    await page.waitForTimeout(500);
    expect(await page.locator("#phrase").inputValue()).toBe("");
    await expect(page.locator(".feedback")).toContainText("no usable symbols");
  });

  for (const invalidEntropy of ["zzzz", ""]) {
    test(`invalid entropy (${invalidEntropy === "" ? "cleared" : invalidEntropy}) does not leave stale derived state after path/More`, async ({
      page,
    }) => {
      await openApp(page);
      await setPhrase(page, GOLDEN_MNEMONIC);
      const staleSeed = await page.locator("#seed").inputValue();
      const staleRoot = await page.locator(".root-key").inputValue();
      expect(staleSeed).not.toBe("");
      expect(staleRoot).not.toBe("");
      expect(await page.locator("tbody.addresses tr").count()).toBeGreaterThan(0);

      await page.locator(".use-entropy").click();
      await selectHexadecimalEntropyType(page);
      await page.locator("#entropy").fill(ABANDON_ENTROPY_HEX);
      await page.waitForTimeout(500);
      await page.locator("#entropy").fill(invalidEntropy);
      await page.waitForTimeout(500);

      await page.locator('a[href="#bip32"]').click();
      await page.locator("#bip32-path").fill("m/0/1");
      await page.locator(".more").click();
      await page.waitForTimeout(1200);

      expect(await page.locator("#seed").inputValue()).toBe("");
      expect(await page.locator(".root-key").inputValue()).toBe("");
      expect(await page.locator("tbody.addresses tr").count()).toBe(0);
      expect(await page.locator("#seed").inputValue()).not.toBe(staleSeed);
      expect(await page.locator(".root-key").inputValue()).not.toBe(staleRoot);
    });
  }

  test("digit-only generated hex keeps mnemonic when entropy panel opens (#14)", async ({ page }) => {
    await page.addInitScript(() => {
      crypto.getRandomValues = (array: Uint8Array) => {
        for (let i = 0; i < array.length; i++) {
          array[i] = 0x11;
        }
        return array;
      };
    });
    await openApp(page);
    await page.locator("#strength").selectOption("12");
    await page.locator(".generate").click();
    await page.waitForTimeout(600);
    const phraseBefore = await page.locator("#phrase").inputValue();
    expect(phraseBefore.split(" ").filter(Boolean).length).toBe(12);

    await page.locator(".use-entropy").click();
    await page.waitForTimeout(300);
    const entropyHex = await page.locator("#entropy").inputValue();
    expect(entropyHex).toMatch(/^[0-9]+$/);
    await page.waitForTimeout(500);
    expect(await page.locator("#phrase").inputValue()).toBe(phraseBefore);
  });
});