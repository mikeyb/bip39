#!/usr/bin/env node
import path from "node:path";
import { fileURLToPath } from "node:url";
import { esbuildAtomic } from "./build-utils.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const entry = path.join(repoRoot, "src/mnemonic/bip39-app.mjs");
const outfile = path.join(repoRoot, "src/js/bip39-mnemonic.js");

await esbuildAtomic(
  outfile,
  {
    entryPoints: [entry],
    bundle: true,
    format: "iife",
    globalName: "__bip39MnemonicExports",
    platform: "browser",
    target: ["es2020"],
    legalComments: "none",
    minify: false,
    footer: {
      js: `
; (function (exports) {
  if (typeof window !== "undefined") {
    window.__bip39MnemonicExports = exports;
    window.WORDLISTS = exports.WORDLISTS;
    window.Mnemonic = exports.Mnemonic;
    window.parsePbkdf2Rounds = exports.parsePbkdf2Rounds;
    window.sha256HexUtf8 = exports.sha256HexUtf8;
    window.sha256HashFirstWordUtf8 = exports.sha256HashFirstWordUtf8;
    Object.defineProperty(window, "PBKDF2_ROUNDS", {
      configurable: true,
      enumerable: true,
      get: function () { return exports.runtime.PBKDF2_ROUNDS; },
      set: function (v) { exports.runtime.PBKDF2_ROUNDS = v; },
    });
  }
})(__bip39MnemonicExports);
`,
    },
  },
  { minBytes: 250_000, label: "bip39-mnemonic.js" },
);

console.log("wrote", outfile);