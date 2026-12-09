#!/usr/bin/env node
import * as esbuild from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const entry = path.join(repoRoot, "src/mnemonic/bip38-bip85-app.mjs");
const outfile = path.join(repoRoot, "src/js/bip38-bip85-scure.js");

await esbuild.build({
  entryPoints: [entry],
  bundle: true,
  format: "iife",
  globalName: "__bip38Bip85ScureExports",
  platform: "browser",
  target: ["es2020"],
  outfile,
  legalComments: "none",
  minify: false,
  footer: {
    js: `
; (function (exports) {
  if (typeof window !== "undefined") {
    window.Bip38Bip85Scure = exports;
  }
})(__bip38Bip85ScureExports);
`,
  },
});

console.log("wrote", outfile);