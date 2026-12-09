import { expect, test } from "@playwright/test";
import { openApp } from "../helpers/playwright-app.js";

async function enableEntropy(page: import("@playwright/test").Page) {
  await page.locator(".use-entropy").check();
  await expect(page.locator(".entropy-container")).toBeVisible();
}

async function checkedEntropyType(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const checked = document.querySelector<HTMLInputElement>(
      'input[name="entropy-type"]:checked',
    );
    return checked?.value ?? "";
  });
}

test.describe("B3 entropy type radios", () => {
  test("dice entropy selects the dice radio", async ({ page }) => {
    await openApp(page);
    await enableEntropy(page);
    await page.locator("#entropy").fill("62535634");
    await page.waitForTimeout(500);
    await expect.poll(() => checkedEntropyType(page)).toBe("dice");
    await expect(page.locator(".entropy-container .type")).toContainText("base 6 (dice)");
  });

  test("card entropy selects the card radio", async ({ page }) => {
    await openApp(page);
    await enableEntropy(page);
    await page.locator("#entropy").fill("ahqs9dtc");
    await page.waitForTimeout(500);
    await expect.poll(() => checkedEntropyType(page)).toBe("card");
  });

  test("card details still select the card radio", async ({ page }) => {
    await openApp(page);
    await enableEntropy(page);
    await page.locator("#entropy").fill("AS AS AS");
    await page.waitForTimeout(500);
    await expect.poll(() => checkedEntropyType(page)).toBe("card");
    await expect(page.locator(".entropy-container .type")).toContainText("card (");
  });

  test("hex entropy after dice reselects the hex radio", async ({ page }) => {
    await openApp(page);
    await enableEntropy(page);
    await page.locator("#entropy").fill("62535634");
    await page.waitForTimeout(500);
    await expect.poll(() => checkedEntropyType(page)).toBe("dice");
    await page.locator("#entropy").fill("4187a8bfd9");
    await page.waitForTimeout(500);
    await expect.poll(() => checkedEntropyType(page)).toBe("hexadecimal");
  });
});