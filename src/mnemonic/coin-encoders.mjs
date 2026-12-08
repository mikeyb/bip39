import { base32, base58, base58check, base58xrp, bech32 } from "@scure/base";
import { sha256 } from "@noble/hashes/sha2.js";
import { ripemd160 } from "@noble/hashes/legacy.js";
import { hmac } from "@noble/hashes/hmac.js";
import { sha512 } from "@noble/hashes/sha2.js";
import * as ed from "@noble/ed25519";
ed.etc.sha512Sync = (...messages) => sha512(ed.etc.concatBytes(...messages));
import crc from "crc";
import { keccak_256 } from "@noble/hashes/sha3.js";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";

const base58Check = base58check(sha256);

const UTXO_NETWORKS = {
  "LTC - Litecoin": {
    bech32: "ltc",
    bip32: { public: 0x019da462, private: 0x019d9cfe },
    pubKeyHash: 0x30,
    scriptHash: 0x32,
    wif: 0xb0,
  },
  "LTCt - Litecoin Testnet": {
    bech32: "litecointestnet",
    bip32: { public: 0x043587cf, private: 0x04358394 },
    pubKeyHash: 0x6f,
    scriptHash: 0xc4,
    wif: 0xef,
  },
  "DOGE - Dogecoin": {
    bip32: { public: 0x02facafd, private: 0x02fac398 },
    pubKeyHash: 0x1e,
    scriptHash: 0x16,
    wif: 0x9e,
  },
  "BCH - Bitcoin Cash": {
    bip32: { public: 0x0488b21e, private: 0x0488ade4 },
    pubKeyHash: 0x00,
    scriptHash: 0x05,
    wif: 0x80,
  },
};

function usesUtxoAddressEncoding(coinName) {
  return coinName in UTXO_NETWORKS;
}

function utxoNetworkForCoin(coinName) {
  const n = UTXO_NETWORKS[coinName];
  if (!n) return null;
  return n;
}

function decodeBase58CheckAddress(address) {
  const data = base58Check.decode(address);
  if (data.length !== 21) {
    throw new Error("unexpected base58check payload");
  }
  return { version: data[0], hash: data.slice(1) };
}

function xrpAddressFromLegacy(legacyAddress) {
  const raw = base58.decode(legacyAddress);
  return base58xrp.encode(raw);
}

function xrpPrivkeyFromWif(wif) {
  const raw = base58.decode(wif);
  return bytesToHex(raw.slice(1, 33));
}

function tronAddressFromUncompressedPubkey(uncompressedPub) {
  const pub = uncompressedPub instanceof Uint8Array ? uncompressedPub : new Uint8Array(uncompressedPub);
  const body = pub.length === 65 && pub[0] === 0x04 ? pub.slice(1) : pub;
  const hash = keccak_256(body);
  const addr20 = hash.slice(-20);
  const versioned = new Uint8Array(21);
  versioned[0] = 0x41;
  versioned.set(addr20, 1);
  return base58Check.encode(versioned);
}

function cosmosAminoPubkey(compressedPub, hrp = "cosmos") {
  const prefix = hexToBytes("EB5AE98721");
  const payload = new Uint8Array(prefix.length + compressedPub.length);
  payload.set(prefix, 0);
  payload.set(compressedPub, prefix.length);
  return bech32.encode(`${hrp}pub`, bech32.toWords(payload));
}

function cosmosAddress(compressedPub, hrp = "cosmos") {
  const digest = ripemd160(sha256(compressedPub));
  return bech32.encode(hrp, bech32.toWords(digest));
}

function cosmosPrivkeyBase64(priv32) {
  let bin = "";
  for (let i = 0; i < priv32.length; i++) bin += String.fromCharCode(priv32[i]);
  return btoa(bin);
}

// --- Stellar strkey (RFC) ---
const STELLAR_VERSION = {
  ed25519PublicKey: 6 << 3,
  ed25519SecretSeed: 18 << 3,
};

function crc16XModem(bytes) {
  return crc.crc16xmodem(bytes);
}

function stellarEncodeCheck(versionByte, payload32) {
  const versioned = new Uint8Array(1 + payload32.length);
  versioned[0] = versionByte;
  versioned.set(payload32, 1);
  const checksum = new Uint8Array(2);
  new DataView(checksum.buffer).setUint16(0, crc16XModem(versioned), true);
  const data = new Uint8Array(versioned.length + 2);
  data.set(versioned, 0);
  data.set(checksum, versioned.length);
  return base32.encode(data);
}

const ED25519_SEED = new TextEncoder().encode("ed25519 seed");
const HARDENED = 0x80000000;

function slip10Ed25519Master(seedHex) {
  const seed = hexToBytes(seedHex);
  const I = hmac(sha512, ED25519_SEED, seed);
  return { key: I.slice(0, 32), chainCode: I.slice(32) };
}

function slip10Ed25519Derive(parent, index) {
  const indexBuffer = new Uint8Array(4);
  new DataView(indexBuffer.buffer).setUint32(0, index);
  const data = new Uint8Array(1 + parent.key.length + 4);
  data[0] = 0;
  data.set(parent.key, 1);
  data.set(indexBuffer, 1 + parent.key.length);
  const I = hmac(sha512, parent.chainCode, data);
  return { key: I.slice(0, 32), chainCode: I.slice(32) };
}

function deriveEd25519Path(path, seedHex) {
  let node = slip10Ed25519Master(seedHex);
  const parts = path.split("/").slice(1);
  for (const part of parts) {
    const hardened = part.endsWith("'");
    const index = parseInt(part.replace("'", ""), 10);
    if (!Number.isFinite(index)) throw new Error(`bad path segment ${part}`);
    const idx = hardened ? index + HARDENED : index;
    if (!hardened) throw new Error("ed25519 path must be hardened");
    node = slip10Ed25519Derive(node, idx);
  }
  return node.key;
}

function stellarRow(path, seedHex) {
  const seed32 = deriveEd25519Path(path, seedHex);
  const pub = ed.getPublicKey(seed32);
  return {
    address: stellarEncodeCheck(STELLAR_VERSION.ed25519PublicKey, pub),
    pubkey: stellarEncodeCheck(STELLAR_VERSION.ed25519PublicKey, pub),
    privkey: stellarEncodeCheck(STELLAR_VERSION.ed25519SecretSeed, seed32),
  };
}

// --- BCH cashaddr (minimal encoder) ---
const CASHADDR_CHARSET = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";

function polymod(values) {
  const GENERATORS = [0x98f2bc8e61, 0x79b76d99e2, 0xf33e5fb3c4, 0xae2eabe2a8, 0x1e4f43e470];
  let chk = 1n;
  for (const value of values) {
    const top = chk >> 35n;
    chk = ((chk & 0x07ffffffffn) << 5n) ^ BigInt(value);
    for (let i = 0; i < GENERATORS.length; i++) {
      if ((top >> BigInt(i)) & 1n) chk ^= BigInt(GENERATORS[i]);
    }
  }
  return chk ^ 1n;
}

function prefixToUint5(prefix) {
  const out = [];
  for (let i = 0; i < prefix.length; i++) out.push(prefix.charCodeAt(i) & 31);
  return out;
}

function convertBits(data, from, to, pad = true) {
  let acc = 0;
  let bits = 0;
  const ret = [];
  const maxv = (1 << to) - 1;
  for (const value of data) {
    acc = (acc << from) | value;
    bits += from;
    while (bits >= to) {
      bits -= to;
      ret.push((acc >> bits) & maxv);
    }
  }
  if (pad && bits > 0) ret.push((acc << (to - bits)) & maxv);
  return ret;
}

function cashaddrEncode(prefix, type, hash20) {
  const TYPE_P2PKH = 0;
  const versionByte = TYPE_P2PKH + (hash20.length === 20 ? 0 : 8);
  const payload = new Uint8Array(1 + hash20.length);
  payload[0] = versionByte;
  payload.set(hash20, 1);
  const prefixData = [...prefixToUint5(prefix), 0];
  const payloadData = convertBits(payload, 8, 5, true);
  const checksumData = [...prefixData, ...payloadData, 0, 0, 0, 0, 0, 0, 0, 0];
  const mod = polymod(checksumData);
  const checksum = [];
  for (let i = 0; i < 8; i++) checksum.push(Number((mod >> BigInt(5 * (7 - i))) & 31n));
  const combined = [...payloadData, ...checksum];
  let encoded = "";
  for (const value of combined) encoded += CASHADDR_CHARSET[value];
  return `${prefix}:${encoded}`;
}

function bchToCashAddress(legacyAddress) {
  const { hash } = decodeBase58CheckAddress(legacyAddress);
  return cashaddrEncode("bitcoincash", "P2PKH", hash);
}

function bchToBitpayAddress(legacyAddress) {
  const { hash } = decodeBase58CheckAddress(legacyAddress);
  const versioned = new Uint8Array(21);
  versioned[0] = 28;
  versioned.set(hash, 1);
  return base58Check.encode(versioned);
}

export {
  usesUtxoAddressEncoding,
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