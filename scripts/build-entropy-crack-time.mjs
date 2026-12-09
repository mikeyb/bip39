#!/usr/bin/env node
import * as esbuild from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const entry = path.join(repoRoot, "src/mnemonic/entropy-crack-time.mjs");
const outfile = path.join(repoRoot, "src/js/entropy-crack-time.js");

await esbuild.build({
  entryPoints: [entry],
  bundle: true,
  format: "iife",
  globalName: "__entropyCrackExports",
  platform: "browser",
  target: ["es2020"],
  outfile,
  legalComments: "none",
  minify: false,
  footer: {
    js: `
; (function (exports) {
  if (typeof window !== "undefined") {
    window.estimateEntropyCrackTime = exports.estimateEntropyCrackTime;
  }
})(__entropyCrackExports);
`,
  },
});

console.log(`wrote ${outfile}`);