#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { esbuildAtomic } from "./build-utils.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const entry = path.join(repoRoot, "src/mnemonic/bip32-app.mjs");
const outfile = path.join(repoRoot, "src/js/bip32-scure.js");

await esbuildAtomic(
  outfile,
  {
    entryPoints: [entry],
    bundle: true,
    format: "iife",
    globalName: "__bip32ScureExports",
    platform: "browser",
    target: ["es2020"],
    legalComments: "none",
    minify: false,
    footer: {
      js: `
; (function (exports) {
  if (typeof window !== "undefined") {
    window.Bip32Scure = exports;
  }
})(__bip32ScureExports);
`,
    },
  },
  { minBytes: 300_000, label: "bip32-scure.js" },
);

console.log("wrote", outfile);