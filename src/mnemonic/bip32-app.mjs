import { HDKey, HARDENED_OFFSET } from "@scure/bip32";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";
import { keccak_256 } from "@noble/hashes/sha3.js";
import { p2ms, p2pkh, p2sh, p2wpkh, p2wsh } from "@scure/btc-signer/payment.js";
import { NETWORK as BTC_MAINNET, TEST_NETWORK } from "@scure/btc-signer/utils.js";
import { WIF } from "@scure/btc-signer/payment.js";
import {
  bchToBitpayAddress,
  bchToCashAddress,
  cosmosAddress,
  cosmosAminoPubkey,
  cosmosPrivkeyBase64,
  stellarRow,
  tronAddressFromUncompressedPubkey,
  usesUtxoAddressEncoding,
  utxoNetworkForCoin,
  xrpAddressFromLegacy,
  xrpPrivkeyFromWif,
} from "./coin-encoders.mjs";

function bufferLike(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const hex = () => bytesToHex(u8);
  return {
    length: u8.length,
    [Symbol.iterator]: u8[Symbol.iterator].bind(u8),
    toString(enc) {
      if (enc === "hex") return hex();
      if (enc === "base64") {
        let bin = "";
        for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
        return btoa(bin);
      }
      return `[Uint8Array ${u8.length}]`;
    },
    slice(...args) {
      return bufferLike(u8.slice(...args));
    },
  };
}

function padPrivateKey32(priv) {
  if (priv.length === 32) return priv;
  if (priv.length > 32) return priv.slice(priv.length - 32);
  const out = new Uint8Array(32);
  out.set(priv, 32 - priv.length);
  return out;
}

function networkToBtcSigner(n) {
  if (!n || typeof n !== "object") return BTC_MAINNET;
  if (n.bech32 === "bcrt") {
    return { bech32: "bcrt", pubKeyHash: 0x6f, scriptHash: 0xc4, wif: 0xef };
  }
  if (n.bech32 === "tb" || n.pubKeyHash === 0x6f) {
    return TEST_NETWORK;
  }
  return {
    bech32: n.bech32 || "bc",
    pubKeyHash: n.pubKeyHash ?? 0x00,
    scriptHash: n.scriptHash ?? 0x05,
    wif: n.wif ?? 0x80,
  };
}

function versionsFromNetwork(network) {
  const b = network?.bip32;
  if (!b) {
    return { private: 0x0488ade4, public: 0x0488b21e };
  }
  return { private: b.private, public: b.public };
}

class ScalarRef {
  constructor(bytes) {
    this._bytes = bytes;
  }
  toBuffer(len) {
    let b = this._bytes;
    if (len === 32) b = padPrivateKey32(b);
    return bufferLike(b);
  }
}

class CompatKeyPair {
  constructor(privateKey, publicKey, network, compressed) {
    this.network = network;
    this.compressed = compressed !== false;
    this._priv = privateKey ? padPrivateKey32(privateKey) : null;
    this._pub = publicKey;
    if (this._priv && !this._pub) {
      this._pub = pubFromPriv(this._priv, this.compressed);
    }
    this.d = this._priv ? new ScalarRef(this._priv) : null;
  }

  getPublicKeyBuffer() {
    return bufferLike(this._pub);
  }

  toWIF() {
    if (!this._priv) throw new Error("No private key");
    const net = networkToBtcSigner(this.network);
    return WIF(net).encode(this._priv);
  }

  getAddress() {
    const net = networkToBtcSigner(this.network);
    const pay = p2pkh(this._pub, net);
    return { toString: () => pay.address };
  }
}

function pubFromPriv(priv, compressed) {
  return secp256k1.getPublicKey(priv, compressed);
}

function compatFromHd(hd, network) {
  return new CompatHDNode(hd, network);
}

class CompatHDNode {
  constructor(hd, network) {
    this._hd = hd;
    this.network = network;
    this.keyPair = null;
    if (hd.privateKey) {
      this.keyPair = new CompatKeyPair(hd.privateKey, hd.publicKey, network, true);
    } else if (hd.publicKey) {
      this.keyPair = new CompatKeyPair(null, hd.publicKey, network, true);
    }
  }

  isNeutered() {
    return !this._hd.privateKey;
  }

  neutered() {
    const pub = this._hd.publicExtendedKey;
    const hd = HDKey.fromExtendedKey(pub, versionsFromNetwork(this.network));
    return compatFromHd(hd, this.network);
  }

  toBase58() {
    if (this._hd.privateKey) return this._hd.privateExtendedKey;
    return this._hd.publicExtendedKey;
  }

  derive(index) {
    const child = this._hd.deriveChild(index);
    return compatFromHd(child, this.network);
  }

  deriveHardened(index) {
    return this.derive(index + HARDENED_OFFSET);
  }

  getPublicKeyBuffer() {
    return bufferLike(this._hd.publicKey);
  }
}

/** Re-serialize root xprv with BIP32 version bytes (BIP85 only accepts xprv/xpub). */
function toBip85RootBase58(compatNode, bip85Network) {
  const hd = compatNode._hd;
  if (!hd.privateKey) {
    throw new Error("Neutered root key cannot be used for BIP85");
  }
  const versions = versionsFromNetwork(bip85Network);
  const rebaked = new HDKey({
    versions,
    depth: hd.depth,
    index: hd.index,
    parentFingerprint: hd.parentFingerprint,
    chainCode: hd.chainCode,
    privateKey: hd.privateKey,
  });
  return rebaked.privateExtendedKey;
}

function fromSeedHex(seedHex, network) {
  const seed = hexToBytes(seedHex);
  const versions = versionsFromNetwork(network);
  const hd = HDKey.fromMasterSeed(seed, versions);
  return compatFromHd(hd, network);
}

function fromBase58(base58, network) {
  const versions = versionsFromNetwork(network);
  const hd = HDKey.fromExtendedKey(base58, versions);
  return compatFromHd(hd, network);
}

function importPublic(pubkeyBytes) {
  return secp256k1.Point.fromBytes(toU8(pubkeyBytes));
}

function publicToAddress(pubkey) {
  const uncompressed = pubkey.toBytes(false);
  const hash = keccak_256(uncompressed.slice(1));
  return hash.slice(-20);
}

function toChecksumAddress(hexAddr) {
  const addr = hexAddr.toLowerCase().replace(/^0x/, "");
  const hash = bytesToHex(keccak_256(new TextEncoder().encode(addr)));
  let out = "0x";
  for (let i = 0; i < addr.length; i++) {
    const ch = addr[i];
    out += parseInt(hash[i], 16) >= 8 ? ch.toUpperCase() : ch;
  }
  return out;
}

function addHexPrefix(hex) {
  return hex.startsWith("0x") ? hex : `0x${hex}`;
}

function bufferToHex(buf) {
  if (buf instanceof Uint8Array) return addHexPrefix(bytesToHex(buf));
  if (buf && typeof buf.toString === "function") return addHexPrefix(buf.toString("hex"));
  return addHexPrefix(bytesToHex(new Uint8Array(buf)));
}

const eth = {
  importPublic,
  publicToAddress,
  toChecksumAddress,
  addHexPrefix,
  bufferToHex,
  keccak256: (data) => keccak_256(data),
};

function isBtcCoinName(name) {
  return (
    name === "BTC - Bitcoin" ||
    name === "BTC - Bitcoin Testnet" ||
    name === "BTC - Bitcoin RegTest"
  );
}

function usesScureBtcStyleAddresses(name) {
  return isBtcCoinName(name) || usesUtxoAddressEncoding(name);
}

function toU8(input) {
  if (input instanceof Uint8Array) return input;
  if (input && typeof input.length === "number") return Uint8Array.from(input);
  throw new Error("Expected byte input");
}

function btcAddressForRow({
  network,
  pubkey,
  segwit,
  isP2wpkh,
  isP2wpkhInP2sh,
  isP2wsh,
  isP2wshInP2sh,
}) {
  const net = networkToBtcSigner(network);
  const pub = toU8(pubkey);
  if (segwit) {
    if (isP2wpkh) {
      return p2wpkh(pub, net).address;
    }
    if (isP2wpkhInP2sh) {
      const w = p2wpkh(pub, net);
      return p2sh(w, net).address;
    }
    if (isP2wsh) {
      const ms = p2ms(1, [pub]);
      return p2wsh(ms, net).address;
    }
    if (isP2wshInP2sh) {
      const ms = p2ms(1, [pub]);
      const w = p2wsh(ms, net);
      return p2sh(w, net).address;
    }
  }
  return p2pkh(pub, net).address;
}

const HDNode = { fromSeedHex, fromBase58 };

function uncompressedPubkeyFromPrivate(priv) {
  const bytes = padPrivateKey32(toU8(priv));
  return secp256k1.getPublicKey(bytes, false);
}

const coins = {
  usesScureBtcStyleAddresses,
  utxoNetworkForCoin,
  xrpAddressFromLegacy,
  xrpPrivkeyFromWif,
  tronAddressFromUncompressedPubkey,
  cosmosAddress,
  cosmosAminoPubkey,
  cosmosPrivkeyBase64,
  stellarRow,
  bchToCashAddress,
  bchToBitpayAddress,
};

export {
  HDNode,
  eth,
  CompatKeyPair,
  isBtcCoinName,
  usesScureBtcStyleAddresses,
  btcAddressForRow,
  networkToBtcSigner,
  bytesToHex,
  uncompressedPubkeyFromPrivate,
  toBip85RootBase58,
  coins,
};