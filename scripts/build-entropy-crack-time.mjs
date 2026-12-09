#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { esbuildAtomic } from "./build-utils.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const entry = path.join(repoRoot, "src/mnemonic/entropy-crack-time.mjs");
const outfile = path.join(repoRoot, "src/js/entropy-crack-time.js");

await esbuildAtomic(
  outfile,
  {
    entryPoints: [entry],
    bundle: true,
    format: "iife",
    globalName: "__entropyCrackExports",
    platform: "browser",
    target: ["es2020"],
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
  },
  { minBytes: 5_000, label: "entropy-crack-time.js" },
);

console.log(`wrote ${outfile}`);