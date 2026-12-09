#!/usr/bin/env node
/**
 * Deterministic standalone HTML: inline script and stylesheet tags from src/index.html.
 * Replaces compile.py (no timestamps or other non-deterministic output).
 */
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { writeAtomic } from "./build-utils.mjs";

const MIN_STANDALONE_BYTES = 1_450_000;
const MIN_SCRIPT_BYTES = {
  "js/dom.js": 2_000,
  "js/tabs.js": 1_000,
  "js/entropy-crack-time.js": 5_000,
  "js/bip39-libs.js": 450_000,
  "js/bitcoinjs-extensions.js": 500,
  "js/segwit-parameters.js": 3_000,
  "js/bip39-mnemonic.js": 250_000,
  "js/bip32-scure.js": 300_000,
  "js/bip38-bip85-scure.js": 150_000,
  "js/split-phrase-shuffle.js": 500,
  "js/entropy.js": 8_000,
  "js/index.js": 80_000,
};

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcRoot = path.join(repoRoot, "src");
const indexPath = path.join(srcRoot, "index.html");
const outPath = path.join(repoRoot, "bip39-standalone.html");

const protobufInquireEval = 'eval("quire".replace(/^/,"re"))';

function patchScriptContentForCsp(scriptBody) {
  return scriptBody.split(protobufInquireEval).join("require");
}

function readScriptChecked(relativePath) {
  const min = MIN_SCRIPT_BYTES[relativePath];
  if (min === undefined) {
    throw new Error(`inline-standalone: no min size registered for ${relativePath}`);
  }
  const filename = path.join(srcRoot, relativePath);
  const st = statSync(filename);
  if (st.size < min) {
    throw new Error(
      `inline-standalone: ${relativePath} too small (${st.size} < ${min}); build upstream bundles first`,
    );
  }
  return patchScriptContentForCsp(readFileSync(filename, "utf8"));
}

let page = readFileSync(indexPath, "utf8");

const scriptsFinder = /<script src="(.*)"><\/script>/g;
const scripts = [...page.matchAll(scriptsFinder)].map((m) => m[1]);

for (const script of scripts) {
  const body = readScriptChecked(script);
  const scriptContent = `<script>${body}</script>`;
  const scriptTag = `<script src="${script}"></script>`;
  page = page.replace(scriptTag, scriptContent);
}

const stylesFinder = /<link rel="stylesheet" href="(.*)">/g;
const styles = [...page.matchAll(stylesFinder)].map((m) => m[1]);
const fontFaceFinder = /@font-face\s*\{[^}]*\}/gs;

for (const style of styles) {
  const filename = path.join(srcRoot, style);
  const st = statSync(filename);
  if (st.size < 100) {
    throw new Error(`inline-standalone: stylesheet ${style} too small (${st.size} bytes)`);
  }
  const css = readFileSync(filename, "utf8").replace(fontFaceFinder, "");
  const styleContent = `<style>${css}</style>`;
  const styleTag = `<link rel="stylesheet" href="${style}">`;
  page = page.replace(styleTag, styleContent);
}

await writeAtomic(outPath, page, {
  minBytes: MIN_STANDALONE_BYTES,
  label: "bip39-standalone.html",
});