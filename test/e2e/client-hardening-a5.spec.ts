import { expect, test } from "@playwright/test";
import {
  GOLDEN_MNEMONIC,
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
});