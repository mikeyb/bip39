#!/usr/bin/env node
/**
 * Deterministic standalone HTML: inline script and stylesheet tags from src/index.html.
 * Replaces compile.py (no timestamps or other non-deterministic output).
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcRoot = path.join(repoRoot, "src");
const indexPath = path.join(srcRoot, "index.html");
const outPath = path.join(repoRoot, "bip39-standalone.html");

const protobufInquireEval = 'eval("quire".replace(/^/,"re"))';

function patchScriptContentForCsp(scriptBody) {
  return scriptBody.split(protobufInquireEval).join("require");
}

let page = readFileSync(indexPath, "utf8");

const scriptsFinder = /<script src="(.*)"><\/script>/g;
const scripts = [...page.matchAll(scriptsFinder)].map((m) => m[1]);

for (const script of scripts) {
  const filename = path.join(srcRoot, script);
  const body = patchScriptContentForCsp(readFileSync(filename, "utf8"));
  const scriptContent = `<script>${body}</script>`;
  const scriptTag = `<script src="${script}"></script>`;
  page = page.replace(scriptTag, scriptContent);
}

const stylesFinder = /<link rel="stylesheet" href="(.*)">/g;
const styles = [...page.matchAll(stylesFinder)].map((m) => m[1]);
const fontFaceFinder = /@font-face\s*\{[^}]*\}/gs;

for (const style of styles) {
  const filename = path.join(srcRoot, style);
  const css = readFileSync(filename, "utf8").replace(fontFaceFinder, "");
  const styleContent = `<style>${css}</style>`;
  const styleTag = `<link rel="stylesheet" href="${style}">`;
  page = page.replace(styleTag, styleContent);
}

writeFileSync(outPath, page, "utf8");