import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { GOLDEN_MNEMONIC, openApp, setPhrase } from "../helpers/playwright-app.js";

test.describe("B3 accessibility", () => {
  test("mnemonic controls have labels, contrast checks, and keyboard focus", async ({ page }) => {
    await openApp(page);
    await setPhrase(page, GOLDEN_MNEMONIC);

    for (const id of ["phrase", "passphrase", "seed", "root-key", "network-phrase"]) {
      await expect(page.locator(`label[for="${id}"]`).first()).toBeVisible();
    }

    const results = await new AxeBuilder({ page })
      .include(["#phrase", "#passphrase", "#seed", "#root-key", "#network-phrase", ".generate"])
      .withRules(["color-contrast", "label"])
      .analyze();

    const serious = results.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    );
    expect(serious).toEqual([]);

    const phrase = page.locator("#phrase");
    await phrase.focus();
    await page.keyboard.press("Tab");
    const focusedTag = await page.evaluate(() => document.activeElement?.tagName ?? "");
    expect(["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(focusedTag)).toBe(true);
  });
});