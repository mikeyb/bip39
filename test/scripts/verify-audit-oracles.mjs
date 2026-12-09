/**
 * Local-only check: #2 oracle fails on current bundle (wrong PBKDF2 rounds) and
 * passes with a minimal issue #2 patch in a temp src/js copy (never committed).
 */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";
import { chromium } from "@playwright/test";

async function selectHexadecimalEntropyType(page) {
  await page.locator('input[name="entropy-type"][value="binary"]').click();
  await page.locator('input[name="entropy-type"][value="hexadecimal"]').click();
}

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const GOLDEN =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const SEED_2048 =
  "5eb00bbddcf069084889a8ab9155568165f5c453ccb85e70811aaed6f6da5fc19a5ac40b389cd370d086206dec8aa6c43daea6690f20ad3d8d48b2d2ce9e38e4";

function applyIssue2Pbkdf2Patch(indexJs) {
  const needle = `    function calcBip32RootKeyFromSeed(phrase, passphrase) {
        seed = mnemonic.toSeed(phrase, passphrase);`;
  const patch = `    function calcBip32RootKeyFromSeed(phrase, passphrase) {
        if (DOM.pbkdf2Rounds.val() == "custom") {
            var customRounds = String(DOM.pbkdf2CustomInput.val()).trim();
            PBKDF2_ROUNDS = customRounds === "" ? 2048 : customRounds;
        }
        seed = mnemonic.toSeed(phrase, passphrase);`;
  const src = readFileSync(indexJs, "utf8");
  if (!src.includes(needle)) throw new Error("issue #2 patch anchor missing");
  writeFileSync(indexJs, src.replace(needle, patch));
}

async function runIssue2Oracle(page, url) {
  await page.goto(url);
  await page.locator(".use-entropy").click();
  await selectHexadecimalEntropyType(page);
  await page.locator(".pbkdf2-rounds").selectOption("custom");
  await page.locator("#pbkdf2-custom-input").fill("");
  await page.locator("#entropy").fill("00000000000000000000000000000000");
  await page.waitForFunction(
    (expected) => document.querySelector("#phrase")?.value === expected,
    GOLDEN,
    { timeout: 3000 },
  );
  const phrase = await page.locator("#phrase").inputValue();
  const seed = await page.locator("#seed").inputValue();
  return {
    pass: phrase === GOLDEN && seed === SEED_2048,
    phrase,
    seed,
  };
}

function buildPatchedStandalone() {
  const dir = mkdtempSync(path.join(tmpdir(), "bip39-oracle-"));
  const work = path.join(dir, "work");
  cpSync(repoRoot, work, {
    recursive: true,
    filter: (src) => !src.includes("node_modules") && !src.includes(".git"),
  });
  cpSync(path.join(repoRoot, "node_modules"), path.join(work, "node_modules"), { recursive: true });
  applyIssue2Pbkdf2Patch(path.join(work, "src/js/index.js"));
  execSync("node scripts/inline-standalone.mjs", { cwd: work, stdio: "pipe" });
  return { dir, html: path.join(work, "bip39-standalone.html") };
}

const currentHtml = path.join(repoRoot, "bip39-standalone.html");
if (!readFileSync(currentHtml, "utf8").includes("abandon")) {
  execSync("npm run build:standalone", { cwd: repoRoot, stdio: "inherit" });
}

const browser = await chromium.launch();
const page = await browser.newPage();
const current = await runIssue2Oracle(page, `file://${currentHtml}`);
const { dir, html: patchedHtml } = buildPatchedStandalone();
const patched = await runIssue2Oracle(page, `file://${patchedHtml}`);
await browser.close();
rmSync(dir, { recursive: true, force: true });

console.log(JSON.stringify({ issue2: { current, patched } }, null, 2));