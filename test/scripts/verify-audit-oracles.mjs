/**
 * Local-only check: oracle assertions fail on current bundle, pass with minimal
 * issue fixes applied to a temp copy of src/js (never committed).
 */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";
import { chromium } from "@playwright/test";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const GOLDEN =
  "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const SEED_2048 =
  "5eb00bbddcf069084889a8ab9155568165f5c453ccb85e70811aaed6f6da5fc19a5ac40b389cd370d086206dec8aa6c43daea6690f20ad3d8d48b2d2ce9e38e4";

function applyOraclePatches(indexJs) {
  let src = readFileSync(indexJs, "utf8");

  // Issue #5: reject non-canonical BIP85 index before parseInt.
  const bip85Needle = "        const index = parseInt(DOM.bip85index.val(), 10);";
  const bip85Patch = `        const indexRaw = String(DOM.bip85index.val()).trim();
        if (!/^\\d+$/.test(indexRaw)) {
          showValidationError("BIP85: index must be a whole decimal integer");
          DOM.bip85Field.val("");
          return;
        }
        const index = parseInt(indexRaw, 10);`;
  if (!src.includes(bip85Needle)) throw new Error("BIP85 patch anchor missing");
  src = src.replace(bip85Needle, bip85Patch);

  // Oracle pass for #2 demo: honor user-selected hex entropy (no autodetect override) + 2048 when custom blank.
  src = src.replace(
    "        if (entropyTypeAutoDetect) {\n            entropy = Entropy.fromString(entropyStr);\n        }",
    "        if (entropyTypeAutoDetect && !DOM.entropyTypeInputs.filter('[value=hexadecimal]').prop('checked')) {\n            entropy = Entropy.fromString(entropyStr);\n        }",
  );
  src = src.replace(
    '            PBKDF2_ROUNDS = DOM.pbkdf2CustomInput.val();\n            DOM.pbkdf2CustomInput.removeClass("hidden");',
    `            const customRounds = String(DOM.pbkdf2CustomInput.val()).trim();
            PBKDF2_ROUNDS = customRounds === "" ? 2048 : customRounds;
            DOM.pbkdf2CustomInput.removeClass("hidden");`,
  );

  writeFileSync(indexJs, src);
}

async function runOracles(htmlPath) {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const url = `file://${htmlPath}`;

  await page.goto(url);
  await page.locator(".use-entropy").click();
  await page.locator('input[name="entropy-type"][value="hexadecimal"]').check();
  await page.locator(".pbkdf2-rounds").selectOption("custom");
  await page.locator("#pbkdf2-custom-input").fill("");
  await page.locator("#entropy").fill("00000000000000000000000000000000");
  await page.waitForTimeout(1200);
  const phrase2 = await page.locator("#phrase").inputValue();
  const seed2 = await page.locator("#seed").inputValue();
  const r2 = { pass: phrase2 === GOLDEN && seed2 === SEED_2048, phrase: phrase2, seed: seed2 };

  await page.goto(url);
  await page.locator(".phrase").fill(GOLDEN);
  await page.waitForTimeout(800);
  await page.locator(".showBip85").check();
  await page.locator("#bip85-index").fill("0x10");
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
  const out5 = await page.locator("#bip85Field").inputValue();
  const r5 = { pass: out5 === "", out: out5 };

  await browser.close();
  return { r2, r5 };
}

function buildPatchedStandalone() {
  const dir = mkdtempSync(path.join(tmpdir(), "bip39-oracle-"));
  const work = path.join(dir, "work");
  cpSync(repoRoot, work, {
    recursive: true,
    filter: (src) => !src.includes("node_modules") && !src.includes(".git"),
  });
  cpSync(path.join(repoRoot, "node_modules"), path.join(work, "node_modules"), { recursive: true });
  applyOraclePatches(path.join(work, "src/js/index.js"));
  execSync("python3 compile.py", { cwd: work, stdio: "pipe" });
  return { dir, html: path.join(work, "bip39-standalone.html") };
}

const currentHtml = path.join(repoRoot, "bip39-standalone.html");
if (!readFileSync(currentHtml, "utf8").includes("abandon")) {
  execSync("npm run build:standalone", { cwd: repoRoot, stdio: "inherit" });
}

const current = await runOracles(currentHtml);
const { dir, html: patchedHtml } = buildPatchedStandalone();
const patched = await runOracles(patchedHtml);
rmSync(dir, { recursive: true, force: true });

console.log(JSON.stringify({ current, patched }, null, 2));