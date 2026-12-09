import { ecb } from "@noble/ciphers/aes.js";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { ripemd160 } from "@noble/hashes/legacy.js";
import { scrypt } from "@noble/hashes/scrypt.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, concatBytes, hexToBytes } from "@noble/hashes/utils.js";
import { createBase58check } from "@scure/base";

const bs58check = createBase58check(sha256);

const SCRYPT_PARAMS = { N: 16384, r: 8, p: 8 };
const SECP256K1_ORDER = secp256k1.Point.Fn.ORDER;

function toU8(input) {
  if (input instanceof Uint8Array) return input;
  if (input && typeof input.length === "number") return new Uint8Array(input);
  throw new Error("Expected byte buffer");
}

function padPrivateKey32(priv) {
  const u8 = toU8(priv);
  if (u8.length === 32) return u8;
  if (u8.length > 32) return u8.slice(u8.length - 32);
  const out = new Uint8Array(32);
  out.set(u8, 32 - u8.length);
  return out;
}

function hash256(data) {
  return sha256(sha256(data));
}

function hash160(data) {
  return ripemd160(sha256(data));
}

function xorBytes(a, b) {
  const out = new Uint8Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i] ^ b[i];
  return out;
}

function aesEcbEncrypt(key32, block16) {
  const cipher = ecb(key32, { disablePadding: true });
  return cipher.encrypt(block16);
}

function aesEcbDecrypt(key32, block16) {
  const cipher = ecb(key32, { disablePadding: true });
  return cipher.decrypt(block16);
}

function scryptDerive(pass, salt, dkLen, progressCallback, params = SCRYPT_PARAMS) {
  return scrypt(pass, salt, {
    N: params.N,
    r: params.r,
    p: params.p,
    dkLen,
    onProgress: progressCallback
      ? (progress) => progressCallback({ percent: progress * 100 })
      : undefined,
  });
}

function normalizedScalar(privateKey) {
  const padded = padPrivateKey32(privateKey);
  const n = SECP256K1_ORDER;
  return ((BigInt(`0x${bytesToHex(padded)}`) % n) + n) % n;
}

/** Match bitcoinjs-bip38 / ecurve encoding (incl. G×0 → 0x00). */
function legacyBip38PubkeyBytes(privateKey, compressed) {
  const scalar = normalizedScalar(privateKey);
  if (scalar === 0n) return new Uint8Array([0x00]);
  const hex = scalar.toString(16).padStart(64, "0");
  return secp256k1.getPublicKey(hexToBytes(hex), compressed);
}

function getAddress(privateKey, compressed) {
  const pub = legacyBip38PubkeyBytes(privateKey, compressed);
  const payload = concatBytes(new Uint8Array([0x00]), hash160(pub));
  return bs58check.encode(payload);
}

function assertNonZeroPrivateKey(priv) {
  for (let i = 0; i < priv.length; i++) {
    if (priv[i] !== 0) return;
  }
  throw new Error("BIP38 refuses all-zero private key");
}

function encryptRaw(buffer, compressed, passphrase, progressCallback, scryptParams) {
  const priv = padPrivateKey32(buffer);
  assertNonZeroPrivateKey(priv);
  const address = getAddress(priv, compressed);
  const secret = new TextEncoder().encode(passphrase.normalize("NFC"));
  const salt = hash256(new TextEncoder().encode(address)).slice(0, 4);
  const scryptBuf = scryptDerive(secret, salt, 64, progressCallback, scryptParams);
  const derivedHalf1 = scryptBuf.slice(0, 32);
  const derivedHalf2 = scryptBuf.slice(32, 64);
  const xorBuf = xorBytes(derivedHalf1, priv);
  const block1 = xorBuf.slice(0, 16);
  const block2 = xorBuf.slice(16, 32);
  const cipherText = concatBytes(
    aesEcbEncrypt(derivedHalf2, block1),
    aesEcbEncrypt(derivedHalf2, block2),
  );
  return concatBytes(
    new Uint8Array([0x01, 0x42, compressed ? 0xe0 : 0xc0]),
    salt,
    cipherText,
  );
}

function finishDecryptRaw(buffer, salt, compressed, scryptBuf) {
  const derivedHalf1 = scryptBuf.slice(0, 32);
  const derivedHalf2 = scryptBuf.slice(32, 64);
  const privKeyBuf = buffer.slice(7, 39);
  const block1 = aesEcbDecrypt(derivedHalf2, privKeyBuf.slice(0, 16));
  const block2 = aesEcbDecrypt(derivedHalf2, privKeyBuf.slice(16, 32));
  const plain = concatBytes(block1, block2);
  const privateKey = xorBytes(derivedHalf1, plain);
  const address = getAddress(privateKey, compressed);
  const checksum = hash256(new TextEncoder().encode(address)).slice(0, 4);
  if (bytesToHex(checksum) !== bytesToHex(salt)) {
    throw new Error("Incorrect passphrase");
  }
  return { privateKey, compressed };
}

function prepareDecryptRaw(buffer, scryptParams = SCRYPT_PARAMS) {
  if (buffer.length !== 39) throw new Error("Invalid BIP38 data length");
  if (buffer[0] !== 0x01) throw new Error("Invalid BIP38 prefix");
  const type = buffer[1];
  if (type === 0x43) return { decryptEC: true };
  if (type !== 0x42) throw new Error("Invalid BIP38 type");
  const flagByte = buffer[2];
  const compressed = flagByte === 0xe0;
  if (!compressed && flagByte !== 0xc0) throw new Error("Invalid BIP38 compression flag");
  return { salt: buffer.slice(3, 7), compressed, scryptParams };
}

function finishDecryptECMult(seedBPass, encryptedPart1, encryptedPart2, passInt, compressed) {
  const derivedHalf1 = seedBPass.slice(0, 32);
  const derivedHalf2 = seedBPass.slice(32, 64);
  const decryptedPart2 = aesEcbDecrypt(derivedHalf2, encryptedPart2);
  const tmp = xorBytes(decryptedPart2, derivedHalf1.slice(16, 32));
  const seedBPart2 = tmp.slice(8, 16);
  const decPart1Input = concatBytes(encryptedPart1, tmp.slice(0, 8));
  const decBlock1 = aesEcbDecrypt(derivedHalf2, decPart1Input.slice(0, 16));
  const seedBPart1 = xorBytes(decBlock1, derivedHalf1.slice(0, 16));
  const seedB = concatBytes(seedBPart1, seedBPart2);
  const factorB = BigInt(`0x${bytesToHex(hash256(seedB))}`);
  const curveN = SECP256K1_ORDER;
  const d = (passInt * factorB) % curveN;
  const hex = d.toString(16).padStart(64, "0");
  return { privateKey: hexToBytes(hex), compressed };
}

function decryptECMult(buffer, passphrase, progressCallback, scryptParams = SCRYPT_PARAMS) {
  const payload = buffer.slice(1);
  const flag = payload[1];
  const compressed = (flag & 0x20) !== 0;
  const hasLotSeq = (flag & 0x04) !== 0;
  if ((flag & 0x24) !== flag) throw new Error("Invalid private key.");
  const addressHash = payload.slice(2, 6);
  const ownerEntropy = payload.slice(6, 14);
  const ownerSalt = hasLotSeq ? ownerEntropy.slice(0, 4) : ownerEntropy;
  const encryptedPart1 = payload.slice(14, 22);
  const encryptedPart2 = payload.slice(22, 38);
  const passBytes = new TextEncoder().encode(passphrase.normalize("NFC"));
  const preFactor = scryptDerive(passBytes, ownerSalt, 32, progressCallback, scryptParams);
  const passFactor = hasLotSeq
    ? hash256(concatBytes(preFactor, ownerEntropy))
    : preFactor;
  const passInt = BigInt(`0x${bytesToHex(passFactor)}`);
  const passPoint = secp256k1.getPublicKey(passFactor, true);
  const seedBPass = scryptDerive(
    passPoint,
    concatBytes(addressHash, ownerEntropy),
    64,
    undefined,
    { N: 1024, r: 1, p: 1 },
  );
  return finishDecryptECMult(seedBPass, encryptedPart1, encryptedPart2, passInt, compressed);
}

function decryptRaw(buffer, passphrase, progressCallback, scryptParams) {
  const prepared = prepareDecryptRaw(buffer, scryptParams);
  if (prepared.decryptEC) {
    return decryptECMult(buffer, passphrase, progressCallback, scryptParams);
  }
  const passBytes = new TextEncoder().encode(passphrase.normalize("NFC"));
  const scryptBuf = scryptDerive(
    passBytes,
    prepared.salt,
    64,
    progressCallback,
    prepared.scryptParams,
  );
  return finishDecryptRaw(buffer, prepared.salt, prepared.compressed, scryptBuf);
}

function encrypt(buffer, compressed, passphrase, progressCallback, scryptParams) {
  return bs58check.encode(encryptRaw(buffer, compressed, passphrase, progressCallback, scryptParams));
}

function decrypt(string, passphrase, progressCallback, scryptParams) {
  return decryptRaw(bs58check.decode(string), passphrase, progressCallback, scryptParams);
}

function verify(string) {
  try {
    const decoded = bs58check.decode(string);
    if (decoded.length !== 39 || decoded[0] !== 0x01) return false;
    const type = decoded[1];
    const flag = decoded[2];
    if (type === 0x42) return flag === 0xc0 || flag === 0xe0;
    if (type === 0x43) return (flag & ~0x24) === 0;
    return false;
  } catch {
    return false;
  }
}

export const bip38 = {
  encrypt,
  decrypt,
  encryptRaw,
  decryptRaw,
  verify,
};