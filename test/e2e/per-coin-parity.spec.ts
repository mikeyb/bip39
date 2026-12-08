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
  rows: Array<{ index: string; address: string; pubkey: string; privkey: string }>;
};

const fixture = JSON.parse(
  readFileSync(
    path.join(path.dirname(fileURLToPath(import.meta.url)), "../fixtures/per-coin-parity.json"),
    "utf8",
  ),
) as { cases: ParityCase[] };

async function applyCase(page: import("@playwright/test").Page, c: ParityCase): Promise<void> {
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
  await page.locator(".rows-to-add").fill("10");
  await page.locator("#bip44 .account").fill(String(c.account));
  await page.evaluate(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    w.$("#bip44 .account").trigger("input");
  });
  await page.waitForTimeout(700);
  await page.waitForFunction(() => document.querySelectorAll(".index").length >= 10, undefined, {
    timeout: 20000,
  });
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
      await applyCase(page, c);
      const rows = await readAddressRows(page, 10);
      expect(rows).toEqual(c.rows);
    });
  }
});