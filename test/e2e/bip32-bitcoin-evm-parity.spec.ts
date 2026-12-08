import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { openApp, readAddressRows } from "../helpers/playwright-app.js";

type ParityCase = {
  mnemonic?: string;
  passphrase?: string;
  coin: string;
  tab: string;
  seed?: string;
  rootKey?: string;
  accountXprv?: string;
  accountXpub?: string;
  rows?: Array<{ index: string; address: string; pubkey: string; privkey: string }>;
  kind?: string;
};

const fixture = JSON.parse(
  readFileSync(
    path.join(path.dirname(fileURLToPath(import.meta.url)), "../fixtures/bip32-bitcoin-evm-parity.json"),
    "utf8",
  ),
) as { cases: ParityCase[] };

async function applyCase(page: import("@playwright/test").Page, c: ParityCase): Promise<void> {
  if (c.kind === "bip32-vector" && c.seed) {
    await page.evaluate(() => {
      window.confirm = () => true;
    });
    await page.locator(".phrase").fill("");
    await page.locator(".passphrase").fill("");
    await page.locator("#seed").fill(c.seed);
    await page.waitForTimeout(900);
  } else if (c.mnemonic) {
    await page.locator(".phrase").fill(c.mnemonic);
    await page.locator(".passphrase").fill(c.passphrase ?? "");
    await page.waitForTimeout(700);
  }

  await page.evaluate((coin) => {
    const select = document.querySelector<HTMLSelectElement>(".network");
    const opt = Array.from(select?.options ?? []).find((o) => o.text === coin);
    if (!opt) throw new Error(`missing coin ${coin}`);
    select!.value = opt.value;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if ((window as any).$) (window as any).$(".network").trigger("change");
  }, c.coin);

  await page.waitForTimeout(1500);

  if (c.coin.includes("Custom")) {
    const coinMatch = c.rows?.[0]?.index?.match(/m\/44'\/(\d+)'/);
    const coinId = coinMatch ? coinMatch[1] : "817";
    await page.locator("#custom-coin-id").fill(coinId);
    await page.evaluate(() => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).$("#custom-coin-id").trigger("change");
    });
    await page.waitForTimeout(800);
  }

  await page.locator(`a[href="#${c.tab}"]`).click();
  await page.waitForTimeout(400);
  if (c.tab === "bip32") {
    const pathValue =
      c.kind === "bip32-vector" && "path" in c && typeof (c as { path?: string }).path === "string"
        ? (c as { path: string }).path
        : "m/44'/0'/0'/0";
    await page.locator("#bip32-path").fill(pathValue);
    await page.waitForTimeout(500);
  }
}

test.describe("bip32/bitcoin/evm parity fixture (sample)", () => {
  const sample = fixture.cases.filter(
    (c, i) => c.kind === "bip32-vector" || i % Math.ceil(fixture.cases.length / 48) === 0,
  );

  test.describe.configure({ mode: "serial", timeout: 600_000 });

  sample.forEach((c, idx) => {
    test(`parity ${idx} ${c.kind ?? "ui"} ${c.coin} ${c.tab}`, async ({ page }) => {
      await openApp(page);
      await applyCase(page, c);

      if (c.rootKey) {
        await expect(page.locator("#root-key")).toHaveValue(c.rootKey);
      }
      if (c.accountXprv) {
        await expect(page.locator("#account-xprv-bip44")).toHaveValue(c.accountXprv);
      }
      if (c.accountXpub) {
        await expect(page.locator("#account-xpub-bip44")).toHaveValue(c.accountXpub);
      }

      if (c.rows?.length) {
        const rows = await readAddressRows(page, c.rows.length);
        for (let i = 0; i < c.rows.length; i++) {
          expect(rows[i]?.index).toBe(c.rows[i]!.index);
          expect(rows[i]?.address).toBe(c.rows[i]!.address);
          expect(rows[i]?.pubkey).toBe(c.rows[i]!.pubkey);
          expect(rows[i]?.privkey).toBe(c.rows[i]!.privkey);
        }
      }
    });
  });
});