/**
 * Loads src/js Mnemonic (sjcl-backed) in Happy DOM for seed/mnemonic checks without changing app code.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Window } from "happy-dom";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const srcJs = path.join(repoRoot, "src/js");

function readSrc(name: string): string {
  return readFileSync(path.join(srcJs, name), "utf8");
}

export type AppMnemonicApi = {
  Mnemonic: new (language: string) => {
    toMnemonic: (data: Uint8Array) => string;
    toSeed: (phrase: string, passphrase?: string) => string;
    generate: (strength: number) => string;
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
  const { document } = window;

  document.body.innerHTML = `
    <div class="entropy-container">
      <select class="pbkdf2-rounds"><option value="2048" selected>2048</option></select>
    </div>
  `;

  const g = window as unknown as Record<string, unknown>;
  g.window = window;
  g.document = document;
  g.crypto = globalThis.crypto;

  g.$ = (sel: string) => {
    const el = document.querySelector(sel) as HTMLElement | null;
    return {
      find: (inner: string) => {
        const innerEl = document.querySelector(`${sel} ${inner}`) as HTMLSelectElement | null;
        return {
          val: () => innerEl?.value,
        };
      },
      val: (v?: string) => {
        if (v !== undefined && el && "value" in el) {
          (el as HTMLInputElement).value = v;
        }
        return el && "value" in el ? (el as HTMLInputElement).value : undefined;
      },
      prop: () => ({ checked: false }),
      trigger: () => {},
      filter: () => ({ prop: () => ({ checked: false }) }),
    };
  };

  const wordlistFiles = [
    "wordlist_english.js",
    "wordlist_japanese.js",
    "wordlist_spanish.js",
    "wordlist_chinese_simplified.js",
    "wordlist_chinese_traditional.js",
    "wordlist_french.js",
    "wordlist_italian.js",
    "wordlist_korean.js",
    "wordlist_czech.js",
    "wordlist_portuguese.js",
  ];

  const exec = (code: string) => window.eval(code);

  const bindGlobal = (code: string, names: string[]) =>
    `${code}\n; for (const __n of ${JSON.stringify(names)}) { try { window[__n] = eval(__n); } catch (_) {} }`;

  exec(bindGlobal(readSrc("sjcl-bip39.js"), ["sjcl"]));
  for (const wl of wordlistFiles) {
    exec(bindGlobal(readSrc(wl), ["WORDLISTS"]));
  }
  exec(bindGlobal(readSrc("jsbip39.js"), ["Mnemonic", "PBKDF2_ROUNDS"]));

  cached = {
    Mnemonic: g.Mnemonic as AppMnemonicApi["Mnemonic"],
    setPbkdf2Rounds: (rounds: number | string) => {
      g.PBKDF2_ROUNDS = rounds;
    },
  };
  cached.setPbkdf2Rounds(DEFAULT_PBKDF2_ROUNDS);
  return cached;
}