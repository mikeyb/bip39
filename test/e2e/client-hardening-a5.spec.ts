import { expect, test } from "@playwright/test";
import {
  GOLDEN_MNEMONIC,
  clickTab,
  ensurePbkdf2Rounds2048,
  openApp,
  readAddressRows,
  setPhrase,
  standalonePageUrl,
} from "../helpers/playwright-app.js";

test.describe("A5 client hardening", () => {
  test("built standalone has strict CSP and makes no network requests while deriving", async ({
    page,
  }) => {
    const httpRequests: string[] = [];
    const consoleErrors: string[] = [];
    await page.addInitScript(() => {
      (window as unknown as { __cspViolations: string[] }).__cspViolations = [];
      document.addEventListener("securitypolicyviolation", (e) => {
        (window as unknown as { __cspViolations: string[] }).__cspViolations.push(
          e.violatedDirective,
        );
      });
    });
    page.on("request", (req) => {
      const url = req.url();
      if (url.startsWith("http://") || url.startsWith("https://")) {
        httpRequests.push(url);
      }
    });
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto(standalonePageUrl());
    await page.waitForSelector(".phrase");
    await ensurePbkdf2Rounds2048(page);

    const cspMeta = await page
      .locator('meta[http-equiv="Content-Security-Policy"]')
      .getAttribute("content");
    expect(cspMeta).toContain("default-src 'none'");
    expect(cspMeta).toContain("connect-src 'none'");
    expect(cspMeta).not.toContain("unsafe-eval");

    await page.locator(".generate").click();
    await expect
      .poll(() => page.locator("#phrase").inputValue(), { timeout: 10_000 })
      .not.toBe("");
    await setPhrase(page, GOLDEN_MNEMONIC);
    const rows = await readAddressRows(page, 1);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0]?.address).toMatch(/^1/);

    const cspViolations = await page.evaluate(
      () => (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [],
    );
    expect(cspViolations).toEqual([]);
    expect(httpRequests).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('every target="_blank" link has rel="noopener noreferrer"', async ({ page }) => {
    await openApp(page);
    const missing = await page.$$eval('a[target="_blank"]', (links) =>
      links
        .filter((a) => {
          const rel = (a.getAttribute("rel") ?? "").toLowerCase();
          return !rel.includes("noopener") || !rel.includes("noreferrer");
        })
        .map((a) => a.getAttribute("href") ?? ""),
    );
    expect(missing).toEqual([]);
  });

  test("invalid mnemonic clears stale seed and derived keys", async ({ page }) => {
    await openApp(page);
    await setPhrase(page, GOLDEN_MNEMONIC);
    await expect(page.locator("#seed")).not.toHaveValue("");
    await page.locator(".phrase").fill("bad mnemonic words here");
    await page.waitForTimeout(900);
    await expect(page.locator("#seed")).toHaveValue("");
    await expect(page.locator("#root-key")).toHaveValue("");
    await expect(page.locator("#extended-priv-key")).toHaveValue("");
    await expect(page.locator("#account-xprv-bip49")).toHaveValue("");
    await expect(page.locator("#bip85Field")).toHaveValue("");
    expect(await page.locator("tbody.addresses tr").count()).toBe(0);
  });

  test("invalid root key keeps the edited value and clears only derived output", async ({
    page,
  }) => {
    await openApp(page);
    const badRoot = "not-a-valid-extended-key";
    await page.locator("#root-key").fill(badRoot);
    await page.waitForTimeout(900);
    await expect(page.locator("#root-key")).toHaveValue(badRoot);
    await expect(page.locator("#extended-priv-key")).toHaveValue("");
    expect(await page.locator("tbody.addresses tr").count()).toBe(0);
  });

  test("cancelled root-key edit restores base58 string not HDNode object", async ({ page }) => {
    await openApp(page);
    await setPhrase(page, GOLDEN_MNEMONIC);
    const original = await page.locator("#root-key").inputValue();
    expect(original).toMatch(/^xprv/);
    await page.evaluate(() => {
      window.confirm = () => false;
    });
    await page.locator("#root-key").fill("edited-root-key-value");
    await page.waitForTimeout(900);
    await expect(page.locator("#root-key")).toHaveValue(original);
  });

  test("invalid seed hex keeps seed field and clears derived output", async ({ page }) => {
    await openApp(page);
    await setPhrase(page, GOLDEN_MNEMONIC);
    await page.evaluate(() => {
      window.confirm = () => true;
    });
    const badSeed = "deadbeef";
    await page.locator("#seed").fill(badSeed);
    await page.waitForTimeout(900);
    await expect(page.locator("#seed")).toHaveValue(badSeed);
    await expect(page.locator("#extended-priv-key")).toHaveValue("");
    expect(await page.locator("tbody.addresses tr").count()).toBe(0);
  });

  test("confirming root-key edit clears seed so tab change cannot restore root from stale hex", async ({
    page,
  }) => {
    await openApp(page);
    await setPhrase(page, GOLDEN_MNEMONIC);
    await expect(page.locator("#seed")).not.toHaveValue("");
    const targetRoot = "not-a-valid-root-after-mnemonic-discard";
    await page.evaluate(() => {
      window.confirm = () => true;
    });
    await page.locator("#root-key").fill(targetRoot);
    await page.waitForTimeout(1200);
    await expect(page.locator("#phrase")).toHaveValue("");
    await expect(page.locator("#seed")).toHaveValue("");
    await clickTab(page, "#bip49");
    await page.waitForTimeout(500);
    await expect(page.locator("#seed")).toHaveValue("");
    await expect(page.locator("#root-key")).toHaveValue(targetRoot);
  });

  test("failed seed validation does not clear the seed field via derived-state reset", async ({
    page,
  }) => {
    await openApp(page);
    await setPhrase(page, GOLDEN_MNEMONIC);
    const goodSeed = await page.locator("#seed").inputValue();
    await page.evaluate(() => {
      window.confirm = () => true;
    });
    const badSeed = `${goodSeed}x`;
    await page.locator("#seed").fill(badSeed);
    await page.waitForTimeout(900);
    await expect(page.locator("#seed")).toHaveValue(badSeed);
  });

  test("privacy toggle hides CSV and blocks QR display", async ({ page }) => {
    await openApp(page);
    await setPhrase(page, GOLDEN_MNEMONIC);
    await clickTab(page, "#csv");
    await expect(page.locator("textarea.csv")).toBeVisible();
    await page.locator(".privacy-screen-toggle").check();
    await expect(page.locator("textarea.csv")).toBeHidden();
    await page.locator("#extended-pub-key").hover();
    await expect(page.locator(".qr-container")).toBeHidden();
  });

  test("BIP38 encrypt accepts 32-byte scalar with leading zero", async ({ page }) => {
    await openApp(page);
    const encrypted = await page.evaluate(() => {
      const libs = (window as unknown as { libs: { bip38: { encrypt: Function } } }).libs;
      const hex = "0034c3528d87149bc402584e5dd7f752a60e47b97273f20e05af74f370274e10";
      const scalar = new Uint8Array(hex.length / 2);
      for (let i = 0; i < scalar.length; i++) {
        scalar[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
      }
      return libs.bip38.encrypt(scalar, false, "testingone", () => {});
    });
    expect(encrypted).toMatch(/^6P/);
  });

  test("generate requires crypto.getRandomValues", async ({ page }) => {
    await openApp(page);
    await page.evaluate(() => {
      const c = window.crypto;
      Object.defineProperty(window, "crypto", {
        configurable: true,
        value: { ...c, getRandomValues: undefined },
      });
    });
    await page.locator(".generate").click();
    await expect(page.locator(".feedback")).toContainText("strong randomness");
    await expect(page.locator("#phrase")).toHaveValue("");
  });

  test("hardened addresses with xpub root rejected on BIP44 tab", async ({ page }) => {
    await openApp(page);
    await setPhrase(page, GOLDEN_MNEMONIC);
    const xpub = await page.locator("#account-xpub-bip44").inputValue();
    expect(xpub).toMatch(/^xpub/);
    await page.evaluate(() => {
      window.confirm = () => true;
    });
    await page.locator("#root-key").fill(xpub);
    await page.waitForTimeout(1200);
    await page.locator(".hardened-addresses").check();
    await page.waitForTimeout(900);
    await expect(page.locator(".feedback")).toContainText("invalid with xpub");
    expect(await page.locator("tbody.addresses tr").count()).toBe(0);
  });
});