import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { openApp, readAddressRows } from "../helpers/playwright-app.js";

type ParityCase = {
  scenarioId: string;
  mnemonic: string;
  passphrase: string;
  coin: string;
  account: number;
  accountXprv?: string;
  accountXpub?: string;
  rows: Array<{ index: string; address: string; pubkey: string; privkey: string }>;
};

const fixture = JSON.parse(
  readFileSync(
    path.join(path.dirname(fileURLToPath(import.meta.url)), "../fixtures/per-coin-parity.json"),
    "utf8",
  ),
) as { cases: ParityCase[] };

/** Replay the 1a4991a capture script (setAccount skipped for XLM; row count not retriggered for XLM). */
async function applyCaseLegacyCapture(
  page: import("@playwright/test").Page,
  c: ParityCase,
): Promise<void> {
  await page.locator(".phrase").fill(c.mnemonic);
  await page.locator(".passphrase").fill(c.passphrase ?? "");
  await page.waitForTimeout(500);
  await page.evaluate((coin) => {
    const select = document.querySelector<HTMLSelectElement>(".network");
    const opt = Array.from(select?.options ?? []).find((o) => o.text === coin);
    if (!opt) throw new Error(`missing coin ${coin}`);
    select!.value = opt.value;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window as any).$(".network").trigger("change");
  }, c.coin);
  await page.waitForTimeout(1500);
  await page.locator('a[href="#bip44"]').click();
  await page.waitForTimeout(400);

  if (c.coin !== "XLM - Stellar") {
    await page.locator(".rows-to-add").fill("10");
    await page.locator("#bip44 .account").fill(String(c.account));
    await page.evaluate(() => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).$("#bip44 .account").trigger("input");
    });
    await page.waitForTimeout(900);
  }

  await page.waitForFunction(
    (n) => document.querySelectorAll(".index").length >= n,
    c.rows.length,
    { timeout: 20000 },
  );
}

test.describe("per-coin parity fixture (sample)", () => {
  const sample = fixture.cases.filter(
    (c, i) => c.scenarioId === "abandon" && (c.account === 0 || i % Math.ceil(fixture.cases.length / 24) === 0),
  );

  test.beforeEach(async ({ page }) => {
    await openApp(page);
  });

  for (const c of sample) {
    test(`${c.scenarioId} ${c.coin} account ${c.account}`, async ({ page }) => {
      await applyCaseLegacyCapture(page, c);
      const rows = await readAddressRows(page, c.rows.length);
      expect(rows).toEqual(c.rows);
      const keys = await page.evaluate(() => ({
        accountXprv: document.querySelector<HTMLInputElement>("#account-xprv-bip44")?.value ?? "",
        accountXpub: document.querySelector<HTMLInputElement>("#account-xpub-bip44")?.value ?? "",
      }));
      expect(keys.accountXprv).toBe(c.accountXprv);
      expect(keys.accountXpub).toBe(c.accountXpub);
    });
  }
});

test.describe("XLM account keys (UI-correct, separate from 1a4991a capture artifact)", () => {
  const corrected = JSON.parse(
    readFileSync(
      path.join(
        path.dirname(fileURLToPath(import.meta.url)),
        "../fixtures/per-coin-parity-xlm-account-keys-corrected.json",
      ),
      "utf8",
    ),
  ) as { cases: Array<ParityCase & { accountXprv: string; accountXpub: string }> };

  test.beforeEach(async ({ page }) => {
    await openApp(page);
  });

  for (const c of corrected.cases) {
    test(`${c.scenarioId} account ${c.account}`, async ({ page }) => {
      await page.locator(".phrase").fill(c.mnemonic);
      await page.evaluate((coin) => {
        const select = document.querySelector<HTMLSelectElement>(".network");
        const opt = Array.from(select?.options ?? []).find((o) => o.text === coin);
        select!.value = opt!.value;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).$(".network").trigger("change");
      }, c.coin);
      await page.waitForTimeout(1500);
      await page.locator("#bip44 .account").fill(String(c.account));
      await page.evaluate(() => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).$("#bip44 .account").trigger("input");
      });
      await page.waitForTimeout(800);
      const keys = await page.evaluate(() => ({
        accountXprv: document.querySelector<HTMLInputElement>("#account-xprv-bip44")?.value ?? "",
        accountXpub: document.querySelector<HTMLInputElement>("#account-xpub-bip44")?.value ?? "",
      }));
      expect(keys.accountXprv).toBe(c.accountXprv);
      expect(keys.accountXpub).toBe(c.accountXpub);
    });
  }
});