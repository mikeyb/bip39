/**
 * Loads src/js Mnemonic (@scure/bip39-backed bundle) in Happy DOM for seed/mnemonic checks.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Window } from "happy-dom";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const srcJs = path.join(repoRoot, "src/js");

export type AppMnemonicApi = {
  Mnemonic: new (language: string) => {
    toMnemonic: (data: Uint8Array) => string;
    toSeed: (phrase: string, passphrase?: string) => string;
    generate: (strength: number) => string;
    check: (phrase: string) => boolean;
  };
  setPbkdf2Rounds: (rounds: number | string) => void;
};

let cached: AppMnemonicApi | null = null;

const DEFAULT_PBKDF2_ROUNDS = 2048;

export function loadAppMnemonic(): AppMnemonicApi {
  if (cached) {
    cached.setPbkdf2Rounds(DEFAULT_PBKDF2_ROUNDS);
    return cached;
  }

  const window = new Window({ url: "http://localhost/" });
  const g = window as unknown as Record<string, unknown>;
  g.window = window;
  g.crypto = globalThis.crypto;

  window.eval(readFileSync(path.join(srcJs, "bip39-mnemonic.js"), "utf8"));

  cached = {
    Mnemonic: g.Mnemonic as AppMnemonicApi["Mnemonic"],
    setPbkdf2Rounds: (rounds: number | string) => {
      g.PBKDF2_ROUNDS = rounds;
    },
  };
  cached.setPbkdf2Rounds(DEFAULT_PBKDF2_ROUNDS);
  return cached;
}