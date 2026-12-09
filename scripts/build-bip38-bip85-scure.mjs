#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { esbuildAtomic } from "./build-utils.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const entry = path.join(repoRoot, "src/mnemonic/bip38-bip85-app.mjs");
const outfile = path.join(repoRoot, "src/js/bip38-bip85-scure.js");

await esbuildAtomic(
  outfile,
  {
    entryPoints: [entry],
    bundle: true,
    format: "iife",
    globalName: "__bip38Bip85ScureExports",
    platform: "browser",
    target: ["es2020"],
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
  },
  { minBytes: 150_000, label: "bip38-bip85-scure.js" },
);

console.log("wrote", outfile);