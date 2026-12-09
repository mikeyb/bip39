import { HDKey } from "@scure/bip32";
import { entropyToMnemonic, mnemonicToSeedSync } from "@scure/bip39";
import { wordlist as englishWordlist } from "@scure/bip39/wordlists/english.js";
import { hmac } from "@noble/hashes/hmac.js";
import { sha512 } from "@noble/hashes/sha2.js";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";
import { encode as wifEncode } from "wif";

const BIP85_KEY = new TextEncoder().encode("bip-entropy-from-k");
const BIP85_DERIVATION_PATH = 83696968;

export const BIP85_APPLICATIONS = {
  BIP39: 39,
  WIF: 2,
  XPRV: 32,
  HEX: 128169,
};

function isValidIndex(index) {
  return typeof index === "number" && index >= 0;
}

function hmacSHA512(key, data) {
  return hmac(sha512, key, data);
}

class BIP85Child {
  constructor(entropyHex, type) {
    this.entropy = entropyHex;
    this.type = type;
  }

  toEntropy() {
    if (this.type === BIP85_APPLICATIONS.XPRV) {
      return this.entropy.slice(64, 128);
    }
    return this.entropy;
  }

  toMnemonic() {
    if (this.type !== BIP85_APPLICATIONS.BIP39) {
      throw new Error("BIP85Child type is not BIP39");
    }
    return entropyToMnemonic(hexToBytes(this.entropy), englishWordlist);
  }

  toWIF() {
    if (this.type !== BIP85_APPLICATIONS.WIF) {
      throw new Error("BIP85Child type is not WIF");
    }
    return wifEncode({
      version: 0x80,
      privateKey: Buffer.from(hexToBytes(this.entropy)),
      compressed: true,
    });
  }

  toXPRV() {
    if (this.type !== BIP85_APPLICATIONS.XPRV) {
      throw new Error("BIP85Child type is not XPRV");
    }
    const chainCode = hexToBytes(this.entropy.slice(0, 64));
    const privateKey = hexToBytes(this.entropy.slice(64, 128));
    const node = new HDKey({
      chainCode,
      privateKey,
      depth: 0,
      index: 0,
      parentFingerprint: 0,
    });
    return node.privateExtendedKey;
  }
}

export class BIP85 {
  constructor(node) {
    this.node = node;
  }

  derive(path, bytesLength = 64) {
    const childNode = this.node.derive(path);
    if (!childNode.privateKey) {
      throw new Error("BIP85 derivation requires a private key");
    }
    const hash = hmacSHA512(BIP85_KEY, childNode.privateKey);
    return bytesToHex(hash.slice(0, bytesLength));
  }

  deriveBIP39(language, words, index = 0) {
    if (!isValidIndex(index)) throw new Error("BIP39 invalid index");
    if (typeof language !== "number") throw new Error("BIP39 invalid language type");
    if (!(language >= 0 && language <= 8)) throw new Error("BIP39 invalid language");
    const entropyLength = (() => {
      switch (words) {
        case 12:
          return 16;
        case 18:
          return 24;
        case 24:
          return 32;
        default:
          throw new Error("BIP39 invalid mnemonic length");
      }
    })();
    const path = `m/${BIP85_DERIVATION_PATH}'/${BIP85_APPLICATIONS.BIP39}'/${language}'/${words}'/${index}'`;
    const entropy = this.derive(path, entropyLength);
    return new BIP85Child(entropy, BIP85_APPLICATIONS.BIP39);
  }

  deriveWIF(index = 0) {
    if (!isValidIndex(index)) throw new Error("WIF invalid index");
    const path = `m/${BIP85_DERIVATION_PATH}'/${BIP85_APPLICATIONS.WIF}'/${index}'`;
    const entropy = this.derive(path, 32);
    return new BIP85Child(entropy, BIP85_APPLICATIONS.WIF);
  }

  deriveXPRV(index = 0) {
    if (!isValidIndex(index)) throw new Error("XPRV invalid index");
    const path = `m/${BIP85_DERIVATION_PATH}'/${BIP85_APPLICATIONS.XPRV}'/${index}'`;
    const entropy = this.derive(path, 64);
    return new BIP85Child(entropy, BIP85_APPLICATIONS.XPRV);
  }

  deriveHex(numBytes, index = 0) {
    if (!isValidIndex(index)) throw new Error("HEX invalid index");
    if (typeof numBytes !== "number") throw new Error("HEX invalid byte length type");
    if (numBytes < 16 || numBytes > 64) throw new Error("HEX invalid byte length");
    const path = `m/${BIP85_DERIVATION_PATH}'/${BIP85_APPLICATIONS.HEX}'/${numBytes}'/${index}'`;
    const entropy = this.derive(path, numBytes);
    return new BIP85Child(entropy, BIP85_APPLICATIONS.HEX);
  }

  static fromBase58(bip32seed) {
    const node = HDKey.fromExtendedKey(bip32seed);
    if (node.depth !== 0) throw new Error("Expected master, got child");
    return new BIP85(node);
  }

  static fromMnemonic(mnemonic, password = "") {
    const seed = mnemonicToSeedSync(mnemonic, password);
    const node = HDKey.fromMasterSeed(seed);
    return new BIP85(node);
  }
}
