import {
  entropyToMnemonic,
  mnemonicToEntropy,
  validateMnemonic,
} from "@scure/bip39";
import { wordlist as english } from "@scure/bip39/wordlists/english.js";
import { wordlist as japanese } from "@scure/bip39/wordlists/japanese.js";
import { wordlist as spanish } from "@scure/bip39/wordlists/spanish.js";
import { wordlist as chineseSimplified } from "@scure/bip39/wordlists/simplified-chinese.js";
import { wordlist as chineseTraditional } from "../../node_modules/@scure/bip39/wordlists/traditional-chinese.js";
import { wordlist as french } from "@scure/bip39/wordlists/french.js";
import { wordlist as italian } from "@scure/bip39/wordlists/italian.js";
import { wordlist as korean } from "@scure/bip39/wordlists/korean.js";
import { wordlist as czech } from "@scure/bip39/wordlists/czech.js";
import { wordlist as portuguese } from "@scure/bip39/wordlists/portuguese.js";
import { pbkdf2 } from "@noble/hashes/pbkdf2.js";
import { sha256, sha512 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import {
  pbkdf2 as pbkdf2WebCrypto,
  sha512 as sha512WebCrypto,
} from "@noble/hashes/webcrypto.js";

const WORDLIST_MAP = {
  english,
  japanese,
  spanish,
  chinese_simplified: chineseSimplified,
  chinese_traditional: chineseTraditional,
  french,
  italian,
  korean,
  czech,
  portuguese,
};

const runtime = { PBKDF2_ROUNDS: 2048 };

function parsePbkdf2Rounds(rounds) {
  if (rounds === undefined || rounds === null) {
    throw new Error("PBKDF2 rounds must be a positive integer");
  }
  const text = String(rounds).trim();
  if (!/^[1-9][0-9]*$/.test(text)) {
    throw new Error("PBKDF2 rounds must be a positive integer");
  }
  const n = Number(text);
  if (!isFinite(n) || Math.floor(n) !== n || String(n) !== text || n > 9007199254740991) {
    throw new Error("PBKDF2 rounds must be a positive integer");
  }
  return n;
}

function nfkd(str) {
  return String(str).normalize("NFKD");
}

function hasWebCryptoSubtle() {
  const crypto = typeof globalThis !== "undefined" ? globalThis.crypto : null;
  return typeof crypto?.subtle === "object" && crypto.subtle !== null;
}

function toUint8Array(byteArray) {
  if (byteArray instanceof Uint8Array) {
    return byteArray;
  }
  return Uint8Array.from(byteArray);
}

function psalt(passphrase) {
  return utf8ToBytes(nfkd("mnemonic" + passphrase));
}

function normalizedMnemonicNfkd(mnemonic, language) {
  const words = splitWords(mnemonic);
  const joined = joinWords(words, language);
  return nfkd(joined);
}

function pbkdf2SeedBytes(mnemonic, passphrase, rounds, language) {
  const nfkdMnemonic = normalizedMnemonicNfkd(mnemonic, language);
  const salt = psalt(passphrase);
  return pbkdf2(sha512, utf8ToBytes(nfkdMnemonic), salt, { c: rounds, dkLen: 64 });
}

async function pbkdf2SeedBytesWebCrypto(mnemonic, passphrase, rounds, language) {
  const nfkdMnemonic = normalizedMnemonicNfkd(mnemonic, language);
  const salt = psalt(passphrase);
  return pbkdf2WebCrypto(sha512WebCrypto, utf8ToBytes(nfkdMnemonic), salt, {
    c: rounds,
    dkLen: 64,
  });
}

async function pbkdf2SeedBytesPreferWebCrypto(mnemonic, passphrase, rounds, language) {
  if (hasWebCryptoSubtle()) {
    try {
      return await pbkdf2SeedBytesWebCrypto(mnemonic, passphrase, rounds, language);
    } catch (_) {
      // fall through to sync pure-JS PBKDF2
    }
  }
  return pbkdf2SeedBytes(mnemonic, passphrase, rounds, language);
}

function splitWords(mnemonic) {
  return String(mnemonic)
    .split(/\s/g)
    .filter((x) => x.length);
}

function joinWords(words, language) {
  const space = language === "japanese" ? "\u3000" : " ";
  return words.join(space);
}

function Mnemonic(language) {
  const wordlist = WORDLIST_MAP[language];
  if (!wordlist || wordlist.length !== 2048) {
    throw new Error(
      "Wordlist should contain 2048 words, but it contains " +
        (wordlist ? wordlist.length : 0) +
        " words.",
    );
  }

  this.generate = function (strength) {
    strength = strength || 128;
    const r = strength % 32;
    if (r > 0) {
      throw (
        "Strength should be divisible by 32, but it is not (" + r + ")."
      );
    }
    const hasStrongCrypto = "crypto" in globalThis && globalThis.crypto !== null;
    if (!hasStrongCrypto) {
      throw (
        "Mnemonic should be generated with strong randomness, but crypto.getRandomValues is unavailable"
      );
    }
    const buffer = new Uint8Array(strength / 8);
    const data = globalThis.crypto.getRandomValues(buffer);
    return this.toMnemonic(data);
  };

  this.toMnemonic = function (byteArray) {
    return entropyToMnemonic(toUint8Array(byteArray), wordlist);
  };

  this.check = function (mnemonic) {
    try {
      const words = splitWords(mnemonic);
      if (words.length === 0 || words.length % 3 > 0) {
        return false;
      }
      const proper = joinWords(words, language);
      return validateMnemonic(proper, wordlist);
    } catch (_) {
      return false;
    }
  };

  this.toRawEntropyHex = function (mnemonic) {
    try {
      const words = splitWords(mnemonic);
      if (words.length === 0 || words.length % 3 > 0) {
        return null;
      }
      const proper = joinWords(words, language);
      return bytesToHex(mnemonicToEntropy(proper, wordlist));
    } catch (_) {
      return null;
    }
  };

  this.toRawEntropyBin = function (mnemonic) {
    const hex = this.toRawEntropyHex(mnemonic);
    if (hex === null) {
      return null;
    }
    let bin = "";
    for (let i = 0; i < hex.length; i += 2) {
      const byte = parseInt(hex.substring(i, i + 2), 16);
      bin += byte.toString(2).padStart(8, "0");
    }
    return bin;
  };

  this.toSeed = function (mnemonic, passphrase) {
    passphrase = passphrase || "";
    const rounds = parsePbkdf2Rounds(runtime.PBKDF2_ROUNDS);
    const words = splitWords(mnemonic);
    const proper = joinWords(words, language);
    const seedBytes = pbkdf2SeedBytes(proper, passphrase, rounds, language);
    return bytesToHex(seedBytes);
  };

  this.splitWords = splitWords;
  this.joinWords = function (words) {
    return joinWords(words, language);
  };
  this.normalizeString = nfkd;
}

function sha256HexUtf8(str) {
  return bytesToHex(sha256(utf8ToBytes(String(str))));
}

function sha256HashFirstWordUtf8(str) {
  const digest = sha256(utf8ToBytes(String(str)));
  return (
    ((digest[0] << 24) | (digest[1] << 16) | (digest[2] << 8) | digest[3]) | 0
  );
}

const WORDLISTS = { ...WORDLIST_MAP };

export {
  Mnemonic,
  WORDLISTS,
  runtime,
  parsePbkdf2Rounds,
  sha256HexUtf8,
  sha256HashFirstWordUtf8,
  pbkdf2SeedBytes,
  pbkdf2SeedBytesWebCrypto,
  pbkdf2SeedBytesPreferWebCrypto,
  hasWebCryptoSubtle,
};