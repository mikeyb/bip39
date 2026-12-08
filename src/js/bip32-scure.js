"use strict";
var __bip32ScureExports = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod2) => __copyProps(__defProp({}, "__esModule", { value: true }), mod2);
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // src/mnemonic/bip32-app.mjs
  var bip32_app_exports = {};
  __export(bip32_app_exports, {
    CompatKeyPair: () => CompatKeyPair,
    HDNode: () => HDNode,
    btcAddressForRow: () => btcAddressForRow,
    bytesToHex: () => bytesToHex,
    eth: () => eth,
    isBtcCoinName: () => isBtcCoinName,
    networkToBtcSigner: () => networkToBtcSigner,
    toBip85RootBase58: () => toBip85RootBase58,
    uncompressedPubkeyFromPrivate: () => uncompressedPubkeyFromPrivate
  });

  // node_modules/@noble/hashes/_u64.js
  var U32_MASK64 = /* @__PURE__ */ (() => BigInt(2 ** 32 - 1))();
  var _32n = /* @__PURE__ */ BigInt(32);
  function fromBig(n, le = false) {
    if (le)
      return { h: Number(n & U32_MASK64), l: Number(n >> _32n & U32_MASK64) };
    return { h: Number(n >> _32n & U32_MASK64) | 0, l: Number(n & U32_MASK64) | 0 };
  }
  function split(lst, le = false) {
    const len = lst.length;
    let Ah = new Uint32Array(len);
    let Al = new Uint32Array(len);
    for (let i = 0; i < len; i++) {
      const { h, l } = fromBig(lst[i], le);
      [Ah[i], Al[i]] = [h, l];
    }
    return [Ah, Al];
  }
  var fromNumH = (n) => n / 2 ** 32 | 0;
  var fromNumL = (n) => n >>> 0;
  function setU64FromNum(view2, byteOffset, n, isLE2) {
    const h = fromNumH(n);
    const l = fromNumL(n);
    view2.setUint32(byteOffset, isLE2 ? l : h, isLE2);
    view2.setUint32(byteOffset + 4, isLE2 ? h : l, isLE2);
  }
  var shrSH = (h, _l, s) => h >>> s;
  var shrSL = (h, l, s) => h << 32 - s | l >>> s;
  var rotrSH = (h, l, s) => h >>> s | l << 32 - s;
  var rotrSL = (h, l, s) => h << 32 - s | l >>> s;
  var rotrBH = (h, l, s) => h << 64 - s | l >>> s - 32;
  var rotrBL = (h, l, s) => h >>> s - 32 | l << 64 - s;
  function add(Ah, Al, Bh, Bl) {
    const l = (Al >>> 0) + (Bl >>> 0);
    return { h: Ah + Bh + (l / 2 ** 32 | 0) | 0, l: l | 0 };
  }
  var add3L = (Al, Bl, Cl) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0);
  var add3H = (low, Ah, Bh, Ch) => Ah + Bh + Ch + (low / 2 ** 32 | 0) | 0;
  var add4L = (Al, Bl, Cl, Dl) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0) + (Dl >>> 0);
  var add4H = (low, Ah, Bh, Ch, Dh) => Ah + Bh + Ch + Dh + (low / 2 ** 32 | 0) | 0;
  var add5L = (Al, Bl, Cl, Dl, El) => (Al >>> 0) + (Bl >>> 0) + (Cl >>> 0) + (Dl >>> 0) + (El >>> 0);
  var add5H = (low, Ah, Bh, Ch, Dh, Eh) => Ah + Bh + Ch + Dh + Eh + (low / 2 ** 32 | 0) | 0;

  // node_modules/@noble/hashes/utils.js
  function isBytes(a) {
    return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in a && a.BYTES_PER_ELEMENT === 1;
  }
  var atitle = (title) => title ? `"${title}" ` : "";
  function anumber(n, title = "") {
    if (typeof n !== "number")
      throw new TypeError(atitle(title) + "expected number, got " + typeof n);
    if (!Number.isSafeInteger(n) || n < 0)
      throw new RangeError(atitle(title) + "expected integer >= 0, got " + n);
    return n;
  }
  function abool(value, title = "") {
    if (typeof value !== "boolean")
      throw new TypeError(atitle(title) + "expected boolean, got type=" + typeof value);
    return value;
  }
  function abytes(value, length, title = "") {
    if (isBytes(value) && (length === void 0 || value.length === length))
      return value;
    if (length !== void 0)
      anumber(length, "length");
    const bytes = isBytes(value);
    const ofLen = length !== void 0 ? ` of length ${length}` : "";
    const got = bytes ? `length=${value.length}` : `type=${typeof value}`;
    const message = atitle(title) + "expected Uint8Array" + ofLen + ", got " + got;
    if (!bytes)
      throw new TypeError(message);
    throw new RangeError(message);
  }
  function ahash(h) {
    if (typeof h !== "function" || typeof h.create !== "function")
      throw new TypeError("expected hash wrapped by utils.createHasher");
    anumber(h.outputLen);
    anumber(h.blockLen);
    if (h.outputLen < 1 || h.blockLen < 1)
      throw new Error("hash blockLen / outputLen must be >= 1");
  }
  var aobject = (value, label) => {
    if (value === null || typeof value !== "object" || Array.isArray(value))
      throw new TypeError((label === "object" ? "" : `"${label}" `) + "expected object, got type=" + typeof value);
  };
  var aopts = (value, label) => {
    aobject(value, label);
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null)
      throw new TypeError(`"${label}" expected plain object`);
    if (Object.hasOwn(value, "__proto__"))
      throw new TypeError(`"${label}.__proto__" is not allowed`);
  };
  function aexists(instance, checkFinished = true) {
    if (instance.destroyed)
      throw new Error("hash was destroyed");
    if (checkFinished && instance.finished)
      throw new Error("digest() was already called");
  }
  function aoutput(out, instance) {
    abytes(out, void 0, "output");
    const min = instance.outputLen;
    if (!(out.length >= min)) {
      throw new RangeError('"output" expected length >= ' + min);
    }
  }
  function u32(arr) {
    return new Uint32Array(arr.buffer, arr.byteOffset, Math.floor(arr.byteLength / 4));
  }
  function clean(...arrays) {
    for (let i = 0; i < arrays.length; i++) {
      arrays[i].fill(0);
    }
  }
  function createView(arr) {
    return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
  }
  function rotr(word, shift) {
    return word << 32 - shift | word >>> shift;
  }
  function rotl(word, shift) {
    return word << shift | word >>> 32 - shift >>> 0;
  }
  var isLE = /* @__PURE__ */ (() => new Uint8Array(new Uint32Array([287454020]).buffer)[0] === 68)();
  function byteSwap(word) {
    return word << 24 & 4278190080 | word << 8 & 16711680 | word >>> 8 & 65280 | word >>> 24 & 255;
  }
  function byteSwap32(arr) {
    for (let i = 0; i < arr.length; i++) {
      arr[i] = byteSwap(arr[i]);
    }
    return arr;
  }
  var swap32IfBE = isLE ? (u) => u : byteSwap32;
  var hasHexBuiltin = /* @__PURE__ */ (() => (
    // @ts-ignore
    typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function"
  ))();
  var hexes = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
  function bytesToHex(bytes) {
    abytes(bytes);
    if (hasHexBuiltin)
      return bytes.toHex();
    let hex2 = "";
    for (let i = 0; i < bytes.length; i++) {
      hex2 += hexes[bytes[i]];
    }
    return hex2;
  }
  function asciiToBase16(ch) {
    return ch >= 48 && ch <= 57 ? ch - 48 : ch >= 65 && ch <= 70 ? ch - (65 - 10) : ch >= 97 && ch <= 102 ? ch - (97 - 10) : void 0;
  }
  function hexToBytes(hex2) {
    if (typeof hex2 !== "string")
      throw new TypeError("hex string expected, got " + typeof hex2);
    if (hasHexBuiltin) {
      try {
        return Uint8Array.fromHex(hex2);
      } catch (error) {
        if (error instanceof SyntaxError)
          throw new RangeError(error.message);
        throw error;
      }
    }
    const hl = hex2.length;
    const al = hl / 2;
    if (hl % 2)
      throw new RangeError("hex string expected, got unpadded hex of length " + hl);
    const array2 = new Uint8Array(al);
    for (let ai = 0, hi = 0; ai < al; ai++, hi += 2) {
      const n1 = asciiToBase16(hex2.charCodeAt(hi));
      const n2 = asciiToBase16(hex2.charCodeAt(hi + 1));
      if (n1 === void 0 || n2 === void 0) {
        const char = hex2[hi] + hex2[hi + 1];
        throw new RangeError('hex string expected, got non-hex character "' + char + '" at index ' + hi);
      }
      array2[ai] = n1 * 16 + n2;
    }
    return array2;
  }
  function concatBytes(...arrays) {
    let sum = 0;
    for (let i = 0; i < arrays.length; i++) {
      const a = arrays[i];
      abytes(a);
      sum += a.length;
    }
    const res = new Uint8Array(sum);
    for (let i = 0, pad = 0; i < arrays.length; i++) {
      const a = arrays[i];
      res.set(a, pad);
      pad += a.length;
    }
    return res;
  }
  function checkOpts(defaults, opts, title = "opts") {
    aopts(defaults, "defaults");
    if (opts !== void 0)
      aopts(opts, title);
    const merged = Object.assign(/* @__PURE__ */ Object.create(null), defaults, opts);
    return merged;
  }
  function createHasher(hashCons, info = {}) {
    if (typeof hashCons !== "function")
      throw new TypeError('"hashCons" expected function, got type=' + typeof hashCons);
    info = checkOpts({}, info, "info");
    const hashC = (msg, opts) => hashCons(opts).update(msg).digest();
    const tmp = hashCons(void 0);
    hashC.outputLen = tmp.outputLen;
    hashC.blockLen = tmp.blockLen;
    hashC.canXOF = tmp.canXOF;
    hashC.create = (opts) => hashCons(opts);
    Object.assign(hashC, info);
    return Object.freeze(hashC);
  }
  function randomBytes(bytesLength = 32) {
    anumber(bytesLength, "bytesLength");
    const cr = typeof globalThis === "object" ? globalThis.crypto : null;
    if (typeof cr?.getRandomValues !== "function")
      throw new Error("crypto.getRandomValues must be defined");
    if (bytesLength > 65536)
      throw new RangeError(`"bytesLength" expected <= 65536, got ${bytesLength}`);
    return cr.getRandomValues(new Uint8Array(bytesLength));
  }
  var oidNist = (suffix) => ({
    // Current NIST hashAlgs suffixes used here fit in one DER subidentifier octet.
    // Larger suffix values would need base-128 OID encoding and a different length byte.
    oid: Uint8Array.from([6, 9, 96, 134, 72, 1, 101, 3, 4, 2, suffix])
  });

  // node_modules/@noble/hashes/_md.js
  function Chi(a, b, c) {
    return a & b ^ ~a & c;
  }
  function Maj(a, b, c) {
    return a & b ^ a & c ^ b & c;
  }
  var HashMD = class {
    constructor(blockLen, outputLen, padOffset, isLE2) {
      __publicField(this, "blockLen");
      __publicField(this, "outputLen");
      __publicField(this, "canXOF", false);
      __publicField(this, "padOffset");
      __publicField(this, "isLE");
      // For partial updates less than block size
      __publicField(this, "buffer");
      __publicField(this, "view");
      __publicField(this, "finished", false);
      __publicField(this, "length", 0);
      __publicField(this, "pos", 0);
      __publicField(this, "destroyed", false);
      this.blockLen = blockLen;
      this.outputLen = outputLen;
      this.padOffset = padOffset;
      this.isLE = isLE2;
      this.buffer = new Uint8Array(blockLen);
      this.view = createView(this.buffer);
    }
    update(data) {
      aexists(this);
      abytes(data);
      const { view: view2, buffer, blockLen } = this;
      const len = data.length;
      let processed = false;
      for (let pos = 0; pos < len; ) {
        const take = Math.min(blockLen - this.pos, len - pos);
        if (take === blockLen) {
          const dataView = createView(data);
          for (; blockLen <= len - pos; pos += blockLen)
            this.process(dataView, pos);
          processed = true;
          continue;
        }
        buffer.set(pos === 0 && take === len ? data : data.subarray(pos, pos + take), this.pos);
        this.pos += take;
        pos += take;
        if (this.pos === blockLen) {
          this.process(view2, 0);
          this.pos = 0;
          processed = true;
        }
      }
      this.length += data.length;
      if (processed)
        this.roundClean();
      return this;
    }
    digestInto(out) {
      aexists(this);
      aoutput(out, this);
      this.finished = true;
      const { buffer, view: view2, blockLen, isLE: isLE2 } = this;
      let { pos } = this;
      buffer[pos++] = 128;
      buffer.fill(0, pos);
      if (this.padOffset > blockLen - pos) {
        this.process(view2, 0);
        buffer.fill(0);
      }
      setU64FromNum(view2, blockLen - 8, this.length * 8, isLE2);
      this.process(view2, 0);
      this.roundClean();
      const oview = out === buffer ? view2 : createView(out);
      const len = this.outputLen;
      const outLen = len / 4;
      const state = this.get();
      if (len % 4 || outLen > state.length)
        throw new Error("invalid outputLen");
      for (let i = 0; i < outLen; i++)
        oview.setUint32(4 * i, state[i], isLE2);
    }
    digest() {
      const { buffer, outputLen } = this;
      this.digestInto(buffer);
      const res = buffer.slice(0, outputLen);
      this.destroy();
      return res;
    }
    _cloneIntoMeta(to) {
      const { buffer, length, finished, destroyed, pos } = this;
      to.destroyed = destroyed;
      to.finished = finished;
      to.length = length;
      to.pos = pos;
      if (pos)
        to.buffer.set(buffer);
      return to;
    }
    clone() {
      return this._cloneInto();
    }
  };
  var SHA256_IV = /* @__PURE__ */ Uint32Array.from([
    1779033703,
    3144134277,
    1013904242,
    2773480762,
    1359893119,
    2600822924,
    528734635,
    1541459225
  ]);
  var SHA512_IV = /* @__PURE__ */ Uint32Array.from([
    1779033703,
    4089235720,
    3144134277,
    2227873595,
    1013904242,
    4271175723,
    2773480762,
    1595750129,
    1359893119,
    2917565137,
    2600822924,
    725511199,
    528734635,
    4215389547,
    1541459225,
    327033209
  ]);

  // node_modules/@noble/hashes/sha2.js
  var SHA256_K = /* @__PURE__ */ Uint32Array.from([
    1116352408,
    1899447441,
    3049323471,
    3921009573,
    961987163,
    1508970993,
    2453635748,
    2870763221,
    3624381080,
    310598401,
    607225278,
    1426881987,
    1925078388,
    2162078206,
    2614888103,
    3248222580,
    3835390401,
    4022224774,
    264347078,
    604807628,
    770255983,
    1249150122,
    1555081692,
    1996064986,
    2554220882,
    2821834349,
    2952996808,
    3210313671,
    3336571891,
    3584528711,
    113926993,
    338241895,
    666307205,
    773529912,
    1294757372,
    1396182291,
    1695183700,
    1986661051,
    2177026350,
    2456956037,
    2730485921,
    2820302411,
    3259730800,
    3345764771,
    3516065817,
    3600352804,
    4094571909,
    275423344,
    430227734,
    506948616,
    659060556,
    883997877,
    958139571,
    1322822218,
    1537002063,
    1747873779,
    1955562222,
    2024104815,
    2227730452,
    2361852424,
    2428436474,
    2756734187,
    3204031479,
    3329325298
  ]);
  var SHA256_W = /* @__PURE__ */ new Uint32Array(64);
  var SHA2_32B = class extends HashMD {
    constructor(outputLen, IV) {
      super(64, outputLen, 8, false);
      // We cannot use array here since array allows indexing by variable
      // which means optimizer/compiler cannot use registers.
      // Numeric initializers matter: starting the fields as `undefined` changes
      // V8's field representation and makes sha256 3x slower (measured).
      __publicField(this, "A", 0);
      __publicField(this, "B", 0);
      __publicField(this, "C", 0);
      __publicField(this, "D", 0);
      __publicField(this, "E", 0);
      __publicField(this, "F", 0);
      __publicField(this, "G", 0);
      __publicField(this, "H", 0);
      this.A = IV[0] | 0;
      this.B = IV[1] | 0;
      this.C = IV[2] | 0;
      this.D = IV[3] | 0;
      this.E = IV[4] | 0;
      this.F = IV[5] | 0;
      this.G = IV[6] | 0;
      this.H = IV[7] | 0;
    }
    get() {
      const { A, B: B2, C, D, E, F, G, H } = this;
      return [A, B2, C, D, E, F, G, H];
    }
    // prettier-ignore
    set(A, B2, C, D, E, F, G, H) {
      this.A = A | 0;
      this.B = B2 | 0;
      this.C = C | 0;
      this.D = D | 0;
      this.E = E | 0;
      this.F = F | 0;
      this.G = G | 0;
      this.H = H | 0;
    }
    _cloneInto(to) {
      (to || (to = new this.constructor())).set(...this.get());
      return this._cloneIntoMeta(to);
    }
    process(view2, offset) {
      for (let i = 0; i < 16; i++, offset += 4)
        SHA256_W[i] = view2.getUint32(offset, false);
      for (let i = 16; i < 64; i++) {
        const W15 = SHA256_W[i - 15];
        const W2 = SHA256_W[i - 2];
        const s0 = rotr(W15, 7) ^ rotr(W15, 18) ^ W15 >>> 3;
        const s1 = rotr(W2, 17) ^ rotr(W2, 19) ^ W2 >>> 10;
        SHA256_W[i] = s1 + SHA256_W[i - 7] + s0 + SHA256_W[i - 16] | 0;
      }
      let { A, B: B2, C, D, E, F, G, H } = this;
      for (let i = 0; i < 64; i++) {
        const sigma1 = rotr(E, 6) ^ rotr(E, 11) ^ rotr(E, 25);
        const T1 = H + sigma1 + Chi(E, F, G) + SHA256_K[i] + SHA256_W[i] | 0;
        const sigma0 = rotr(A, 2) ^ rotr(A, 13) ^ rotr(A, 22);
        const T2 = sigma0 + Maj(A, B2, C) | 0;
        H = G;
        G = F;
        F = E;
        E = D + T1 | 0;
        D = C;
        C = B2;
        B2 = A;
        A = T1 + T2 | 0;
      }
      A = A + this.A | 0;
      B2 = B2 + this.B | 0;
      C = C + this.C | 0;
      D = D + this.D | 0;
      E = E + this.E | 0;
      F = F + this.F | 0;
      G = G + this.G | 0;
      H = H + this.H | 0;
      this.set(A, B2, C, D, E, F, G, H);
    }
    roundClean() {
      clean(SHA256_W);
    }
    destroy() {
      this.destroyed = true;
      this.set(0, 0, 0, 0, 0, 0, 0, 0);
      clean(this.buffer);
    }
  };
  var _SHA256 = class extends SHA2_32B {
    constructor() {
      super(32, SHA256_IV);
    }
  };
  var K512 = /* @__PURE__ */ (() => split([
    "0x428a2f98d728ae22",
    "0x7137449123ef65cd",
    "0xb5c0fbcfec4d3b2f",
    "0xe9b5dba58189dbbc",
    "0x3956c25bf348b538",
    "0x59f111f1b605d019",
    "0x923f82a4af194f9b",
    "0xab1c5ed5da6d8118",
    "0xd807aa98a3030242",
    "0x12835b0145706fbe",
    "0x243185be4ee4b28c",
    "0x550c7dc3d5ffb4e2",
    "0x72be5d74f27b896f",
    "0x80deb1fe3b1696b1",
    "0x9bdc06a725c71235",
    "0xc19bf174cf692694",
    "0xe49b69c19ef14ad2",
    "0xefbe4786384f25e3",
    "0x0fc19dc68b8cd5b5",
    "0x240ca1cc77ac9c65",
    "0x2de92c6f592b0275",
    "0x4a7484aa6ea6e483",
    "0x5cb0a9dcbd41fbd4",
    "0x76f988da831153b5",
    "0x983e5152ee66dfab",
    "0xa831c66d2db43210",
    "0xb00327c898fb213f",
    "0xbf597fc7beef0ee4",
    "0xc6e00bf33da88fc2",
    "0xd5a79147930aa725",
    "0x06ca6351e003826f",
    "0x142929670a0e6e70",
    "0x27b70a8546d22ffc",
    "0x2e1b21385c26c926",
    "0x4d2c6dfc5ac42aed",
    "0x53380d139d95b3df",
    "0x650a73548baf63de",
    "0x766a0abb3c77b2a8",
    "0x81c2c92e47edaee6",
    "0x92722c851482353b",
    "0xa2bfe8a14cf10364",
    "0xa81a664bbc423001",
    "0xc24b8b70d0f89791",
    "0xc76c51a30654be30",
    "0xd192e819d6ef5218",
    "0xd69906245565a910",
    "0xf40e35855771202a",
    "0x106aa07032bbd1b8",
    "0x19a4c116b8d2d0c8",
    "0x1e376c085141ab53",
    "0x2748774cdf8eeb99",
    "0x34b0bcb5e19b48a8",
    "0x391c0cb3c5c95a63",
    "0x4ed8aa4ae3418acb",
    "0x5b9cca4f7763e373",
    "0x682e6ff3d6b2b8a3",
    "0x748f82ee5defb2fc",
    "0x78a5636f43172f60",
    "0x84c87814a1f0ab72",
    "0x8cc702081a6439ec",
    "0x90befffa23631e28",
    "0xa4506cebde82bde9",
    "0xbef9a3f7b2c67915",
    "0xc67178f2e372532b",
    "0xca273eceea26619c",
    "0xd186b8c721c0c207",
    "0xeada7dd6cde0eb1e",
    "0xf57d4f7fee6ed178",
    "0x06f067aa72176fba",
    "0x0a637dc5a2c898a6",
    "0x113f9804bef90dae",
    "0x1b710b35131c471b",
    "0x28db77f523047d84",
    "0x32caab7b40c72493",
    "0x3c9ebe0a15c9bebc",
    "0x431d67c49c100d4c",
    "0x4cc5d4becb3e42b6",
    "0x597f299cfc657e2a",
    "0x5fcb6fab3ad6faec",
    "0x6c44198c4a475817"
  ].map((n) => BigInt(n))))();
  var SHA512_Kh = /* @__PURE__ */ (() => K512[0])();
  var SHA512_Kl = /* @__PURE__ */ (() => K512[1])();
  var SHA512_W_H = /* @__PURE__ */ new Uint32Array(80);
  var SHA512_W_L = /* @__PURE__ */ new Uint32Array(80);
  var SHA2_64B = class extends HashMD {
    constructor(outputLen, IV) {
      super(128, outputLen, 16, false);
      // We cannot use array here since array allows indexing by variable
      // which means optimizer/compiler cannot use registers.
      // h -- high 32 bits, l -- low 32 bits
      // Numeric initializers matter: starting the fields as `undefined` changes
      // V8's field representation and slows hashing down (measured on sha256).
      __publicField(this, "Ah", 0);
      __publicField(this, "Al", 0);
      __publicField(this, "Bh", 0);
      __publicField(this, "Bl", 0);
      __publicField(this, "Ch", 0);
      __publicField(this, "Cl", 0);
      __publicField(this, "Dh", 0);
      __publicField(this, "Dl", 0);
      __publicField(this, "Eh", 0);
      __publicField(this, "El", 0);
      __publicField(this, "Fh", 0);
      __publicField(this, "Fl", 0);
      __publicField(this, "Gh", 0);
      __publicField(this, "Gl", 0);
      __publicField(this, "Hh", 0);
      __publicField(this, "Hl", 0);
      this.Ah = IV[0] | 0;
      this.Al = IV[1] | 0;
      this.Bh = IV[2] | 0;
      this.Bl = IV[3] | 0;
      this.Ch = IV[4] | 0;
      this.Cl = IV[5] | 0;
      this.Dh = IV[6] | 0;
      this.Dl = IV[7] | 0;
      this.Eh = IV[8] | 0;
      this.El = IV[9] | 0;
      this.Fh = IV[10] | 0;
      this.Fl = IV[11] | 0;
      this.Gh = IV[12] | 0;
      this.Gl = IV[13] | 0;
      this.Hh = IV[14] | 0;
      this.Hl = IV[15] | 0;
    }
    // prettier-ignore
    get() {
      const { Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl } = this;
      return [Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl];
    }
    // prettier-ignore
    set(Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl) {
      this.Ah = Ah | 0;
      this.Al = Al | 0;
      this.Bh = Bh | 0;
      this.Bl = Bl | 0;
      this.Ch = Ch | 0;
      this.Cl = Cl | 0;
      this.Dh = Dh | 0;
      this.Dl = Dl | 0;
      this.Eh = Eh | 0;
      this.El = El | 0;
      this.Fh = Fh | 0;
      this.Fl = Fl | 0;
      this.Gh = Gh | 0;
      this.Gl = Gl | 0;
      this.Hh = Hh | 0;
      this.Hl = Hl | 0;
    }
    _cloneInto(to) {
      (to || (to = new this.constructor())).set(...this.get());
      return this._cloneIntoMeta(to);
    }
    process(view2, offset) {
      for (let i = 0; i < 16; i++, offset += 4) {
        SHA512_W_H[i] = view2.getUint32(offset);
        SHA512_W_L[i] = view2.getUint32(offset += 4);
      }
      for (let i = 16; i < 80; i++) {
        const W15h = SHA512_W_H[i - 15] | 0;
        const W15l = SHA512_W_L[i - 15] | 0;
        const s0h = rotrSH(W15h, W15l, 1) ^ rotrSH(W15h, W15l, 8) ^ shrSH(W15h, W15l, 7);
        const s0l = rotrSL(W15h, W15l, 1) ^ rotrSL(W15h, W15l, 8) ^ shrSL(W15h, W15l, 7);
        const W2h = SHA512_W_H[i - 2] | 0;
        const W2l = SHA512_W_L[i - 2] | 0;
        const s1h = rotrSH(W2h, W2l, 19) ^ rotrBH(W2h, W2l, 61) ^ shrSH(W2h, W2l, 6);
        const s1l = rotrSL(W2h, W2l, 19) ^ rotrBL(W2h, W2l, 61) ^ shrSL(W2h, W2l, 6);
        const SUMl = add4L(s0l, s1l, SHA512_W_L[i - 7], SHA512_W_L[i - 16]);
        const SUMh = add4H(SUMl, s0h, s1h, SHA512_W_H[i - 7], SHA512_W_H[i - 16]);
        SHA512_W_H[i] = SUMh | 0;
        SHA512_W_L[i] = SUMl | 0;
      }
      let { Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl } = this;
      for (let i = 0; i < 80; i++) {
        const sigma1h = rotrSH(Eh, El, 14) ^ rotrSH(Eh, El, 18) ^ rotrBH(Eh, El, 41);
        const sigma1l = rotrSL(Eh, El, 14) ^ rotrSL(Eh, El, 18) ^ rotrBL(Eh, El, 41);
        const CHIh = Eh & Fh ^ ~Eh & Gh;
        const CHIl = El & Fl ^ ~El & Gl;
        const T1ll = add5L(Hl, sigma1l, CHIl, SHA512_Kl[i], SHA512_W_L[i]);
        const T1h = add5H(T1ll, Hh, sigma1h, CHIh, SHA512_Kh[i], SHA512_W_H[i]);
        const T1l = T1ll | 0;
        const sigma0h = rotrSH(Ah, Al, 28) ^ rotrBH(Ah, Al, 34) ^ rotrBH(Ah, Al, 39);
        const sigma0l = rotrSL(Ah, Al, 28) ^ rotrBL(Ah, Al, 34) ^ rotrBL(Ah, Al, 39);
        const MAJh = Ah & Bh ^ Ah & Ch ^ Bh & Ch;
        const MAJl = Al & Bl ^ Al & Cl ^ Bl & Cl;
        Hh = Gh | 0;
        Hl = Gl | 0;
        Gh = Fh | 0;
        Gl = Fl | 0;
        Fh = Eh | 0;
        Fl = El | 0;
        ({ h: Eh, l: El } = add(Dh | 0, Dl | 0, T1h | 0, T1l | 0));
        Dh = Ch | 0;
        Dl = Cl | 0;
        Ch = Bh | 0;
        Cl = Bl | 0;
        Bh = Ah | 0;
        Bl = Al | 0;
        const All = add3L(T1l, sigma0l, MAJl);
        Ah = add3H(All, T1h, sigma0h, MAJh);
        Al = All | 0;
      }
      ({ h: Ah, l: Al } = add(this.Ah | 0, this.Al | 0, Ah | 0, Al | 0));
      ({ h: Bh, l: Bl } = add(this.Bh | 0, this.Bl | 0, Bh | 0, Bl | 0));
      ({ h: Ch, l: Cl } = add(this.Ch | 0, this.Cl | 0, Ch | 0, Cl | 0));
      ({ h: Dh, l: Dl } = add(this.Dh | 0, this.Dl | 0, Dh | 0, Dl | 0));
      ({ h: Eh, l: El } = add(this.Eh | 0, this.El | 0, Eh | 0, El | 0));
      ({ h: Fh, l: Fl } = add(this.Fh | 0, this.Fl | 0, Fh | 0, Fl | 0));
      ({ h: Gh, l: Gl } = add(this.Gh | 0, this.Gl | 0, Gh | 0, Gl | 0));
      ({ h: Hh, l: Hl } = add(this.Hh | 0, this.Hl | 0, Hh | 0, Hl | 0));
      this.set(Ah, Al, Bh, Bl, Ch, Cl, Dh, Dl, Eh, El, Fh, Fl, Gh, Gl, Hh, Hl);
    }
    roundClean() {
      clean(SHA512_W_H, SHA512_W_L);
    }
    destroy() {
      this.destroyed = true;
      clean(this.buffer);
      this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    }
  };
  var _SHA512 = class extends SHA2_64B {
    constructor() {
      super(64, SHA512_IV);
    }
  };
  var sha256 = /* @__PURE__ */ createHasher(
    () => new _SHA256(),
    /* @__PURE__ */ oidNist(1)
  );
  var sha512 = /* @__PURE__ */ createHasher(
    () => new _SHA512(),
    /* @__PURE__ */ oidNist(3)
  );

  // node_modules/@noble/curves/utils.js
  function aarray(item, title, inner = () => {
  }) {
    if (!Array.isArray(item))
      throw new TypeError(`"${title}" expected array, got type=${typeof item}`);
    for (let i = 0; i < item.length; i++)
      inner(item[i], `${title}[${i}]`);
    return item;
  }
  var abytes2 = (value, length, title) => abytes(value, length, title);
  var anumber2 = anumber;
  function astring(value, title = "") {
    if (typeof value !== "string") {
      const prefix = title && `"${title}" `;
      throw new TypeError(prefix + "expected string, got type=" + typeof value);
    }
    return value;
  }
  function aobject2(value, title = "object") {
    if (value === null || typeof value !== "object" || Array.isArray(value))
      throw new TypeError(title === "object" ? "expected valid options object" : `"${title}" expected object, got type=${typeof value}`);
    return value;
  }
  function afunction(value, title) {
    if (typeof value !== "function")
      throw new TypeError(`"${title}" is invalid: expected function, got ${typeof value}`);
    return value;
  }
  var bytesToHex2 = bytesToHex;
  var concatBytes2 = (...arrays) => concatBytes(...arrays);
  var hexToBytes2 = (hex2) => hexToBytes(hex2);
  var isBytes2 = isBytes;
  var randomBytes2 = (bytesLength) => randomBytes(bytesLength);
  var _0n = /* @__PURE__ */ BigInt(0);
  var _1n = /* @__PURE__ */ BigInt(1);
  var atitle2 = (title) => title ? `"${title}" ` : "";
  function abool2(value, title = "") {
    if (typeof value !== "boolean")
      throw new TypeError(atitle2(title) + "expected boolean, got type=" + typeof value);
    return value;
  }
  function abignumber(n) {
    if (typeof n === "bigint") {
      if (!isPosBig(n))
        throw new RangeError("positive bigint expected, got " + n);
    } else
      anumber2(n);
    return n;
  }
  function asafenumber(value, title = "") {
    if (typeof value !== "number") {
      const prefix = title && `"${title}" `;
      throw new TypeError(prefix + "expected number, got type=" + typeof value);
    }
    if (!Number.isSafeInteger(value)) {
      const prefix = title && `"${title}" `;
      throw new RangeError(prefix + "expected safe integer, got " + value);
    }
  }
  function numberToHexUnpadded(num2) {
    const hex2 = abignumber(num2).toString(16);
    return hex2.length & 1 ? "0" + hex2 : hex2;
  }
  function hexToNumber(hex2) {
    if (typeof hex2 !== "string")
      throw new TypeError("hex string expected, got " + typeof hex2);
    return hex2 === "" ? _0n : BigInt("0x" + hex2);
  }
  function bytesToNumberBE(bytes) {
    return hexToNumber(bytesToHex(bytes));
  }
  function bytesToNumberLE(bytes) {
    return hexToNumber(bytesToHex(copyBytes(abytes(bytes)).reverse()));
  }
  function numberToBytesBE(n, len) {
    anumber(len);
    if (len === 0)
      throw new Error("zero output length is invalid");
    n = abignumber(n);
    const expectedLen = len * 2;
    const hex2 = n.toString(16);
    if (hex2.length > expectedLen)
      throw new RangeError("number is too large");
    return hexToBytes(hex2.padStart(expectedLen, "0"));
  }
  function numberToBytesLE(n, len) {
    return numberToBytesBE(n, len).reverse();
  }
  function copyBytes(bytes) {
    return Uint8Array.from(abytes2(bytes));
  }
  function asciiToBytes(ascii) {
    if (typeof ascii !== "string")
      throw new TypeError("ascii string expected, got " + typeof ascii);
    return Uint8Array.from(ascii, (c, i) => {
      const charCode = c.charCodeAt(0);
      if (c.length !== 1 || charCode > 127) {
        throw new RangeError(`string contains non-ASCII character "${ascii[i]}" with code ${charCode} at position ${i}`);
      }
      return charCode;
    });
  }
  function isPosBig(n) {
    return typeof n === "bigint" && _0n <= n;
  }
  function inRange(n, min, max) {
    return isPosBig(n) && isPosBig(min) && isPosBig(max) && min <= n && n < max;
  }
  function aInRange(title, n, min, max) {
    if (!inRange(n, min, max))
      throw new RangeError("expected valid " + title + ": " + min + " <= n < " + max + ", got " + n);
  }
  function bitLen(n) {
    if (n < _0n)
      throw new Error("expected non-negative bigint, got " + n);
    return n === _0n ? 0 : n.toString(2).length;
  }
  var bitMask = (n) => {
    asafenumber(n, "n");
    return (_1n << BigInt(n)) - _1n;
  };
  function createHmacDrbg(hashLen, qByteLen, hmacFn) {
    anumber(hashLen, "hashLen");
    anumber(qByteLen, "qByteLen");
    if (typeof hmacFn !== "function")
      throw new TypeError("hmacFn must be a function");
    const u8n = (len) => new Uint8Array(len);
    const NULL = Uint8Array.of();
    const byte0 = Uint8Array.of(0);
    const byte1 = Uint8Array.of(1);
    const _maxDrbgIters = 1e3;
    let v = u8n(hashLen);
    let k = u8n(hashLen);
    let i = 0;
    const reset = () => {
      v.fill(1);
      k.fill(0);
      i = 0;
    };
    const h = (...msgs) => hmacFn(k, concatBytes2(v, ...msgs));
    const reseed = (seed = NULL) => {
      k = h(byte0, seed);
      v = h();
      if (seed.length === 0)
        return;
      k = h(byte1, seed);
      v = h();
    };
    const gen = () => {
      if (i++ >= _maxDrbgIters)
        throw new Error("drbg: tried max amount of iterations");
      let len = 0;
      const out = [];
      while (len < qByteLen) {
        v = h();
        const sl = v.slice();
        out.push(sl);
        len += v.length;
      }
      return concatBytes2(...out);
    };
    const genUntil = (seed, pred) => {
      reset();
      reseed(seed);
      let res = void 0;
      while ((res = pred(gen())) === void 0)
        reseed();
      reset();
      return res;
    };
    return genUntil;
  }
  function validateObject(object, fields = {}, optFields = {}, title = "object") {
    aobject2(object, title);
    aobject2(fields, "fields");
    aobject2(optFields, "optFields");
    function checkField(fieldName, expectedType, isOpt) {
      const label = title === "object" ? `param "${String(fieldName)}"` : `"${title}.${String(fieldName)}"`;
      const val = object[fieldName];
      if (!Object.hasOwn(object, fieldName) && (isOpt ? val !== void 0 : expectedType !== "function")) {
        throw new TypeError(`${label} is invalid: expected own property`);
      }
      if (isOpt && val === void 0)
        return;
      const current = typeof val;
      if (current !== expectedType || val === null)
        throw new TypeError(`${label} is invalid: expected ${expectedType}, got ${current}`);
    }
    const iter = (f, isOpt) => Object.entries(f).forEach(([k, v]) => checkField(k, v, isOpt));
    iter(fields, false);
    iter(optFields, true);
  }

  // node_modules/@noble/curves/abstract/modular.js
  var _0n2 = /* @__PURE__ */ BigInt(0);
  var _1n2 = /* @__PURE__ */ BigInt(1);
  var _2n = /* @__PURE__ */ BigInt(2);
  var _3n = /* @__PURE__ */ BigInt(3);
  var _4n = /* @__PURE__ */ BigInt(4);
  var _5n = /* @__PURE__ */ BigInt(5);
  var _7n = /* @__PURE__ */ BigInt(7);
  var _8n = /* @__PURE__ */ BigInt(8);
  var _9n = /* @__PURE__ */ BigInt(9);
  var _15n = /* @__PURE__ */ BigInt(15);
  var _16n = /* @__PURE__ */ BigInt(16);
  var POW_WINDOWED_MIN = /* @__PURE__ */ BigInt("0x10000000000000000");
  function mod(a, b) {
    if (b <= _0n2)
      throw new Error("mod: expected positive modulus, got " + b);
    const result = a % b;
    return result >= _0n2 ? result : b + result;
  }
  function pow(num2, power, modulo) {
    if (modulo <= _1n2)
      throw new Error("pow: expected modulus > 1, got " + modulo);
    if (typeof power !== "bigint")
      throw new TypeError("invalid exponent: expected bigint, got " + typeof power);
    if (power < _0n2)
      throw new Error("invalid exponent, negatives unsupported");
    if (power === _0n2)
      return _1n2;
    if (power === _1n2)
      return num2;
    let d = num2 % modulo;
    if (d < _0n2)
      d += modulo;
    if (power < POW_WINDOWED_MIN) {
      let p2 = _1n2;
      while (power > _0n2) {
        if (power & _1n2)
          p2 = p2 * d % modulo;
        d = d * d % modulo;
        power >>= _1n2;
      }
      return p2;
    }
    const digits = [];
    while (power > _0n2) {
      digits.push(Number(power & _15n));
      power >>= _4n;
    }
    const table = new Array(16);
    table[0] = _1n2;
    table[1] = d;
    for (let i = 2; i < 16; i++)
      table[i] = table[i - 1] * d % modulo;
    let p = table[digits[digits.length - 1]];
    for (let w = digits.length - 2; w >= 0; w--) {
      p = p * p % modulo;
      p = p * p % modulo;
      p = p * p % modulo;
      p = p * p % modulo;
      const digit = digits[w];
      if (digit !== 0)
        p = p * table[digit] % modulo;
    }
    return p;
  }
  function pow2(x, power, modulo) {
    if (modulo <= _1n2)
      throw new Error("pow2: expected modulus > 1, got " + modulo);
    if (power < _0n2)
      throw new Error("pow2: expected non-negative exponent, got " + power);
    let res = x;
    while (power-- > _0n2) {
      res *= res;
      res %= modulo;
    }
    return res;
  }
  function invert(number, modulo) {
    if (number === _0n2)
      throw new Error("invert: expected non-zero number");
    if (modulo <= _1n2)
      throw new Error("invert: expected modulus > 1, got " + modulo);
    let a = mod(number, modulo);
    let b = modulo;
    let x = _0n2, u = _1n2;
    while (a !== _0n2) {
      const q = b / a;
      const r = b - a * q;
      const m = x - u * q;
      b = a, a = r, x = u, u = m;
    }
    const gcd = b;
    if (gcd !== _1n2)
      throw new Error("invert: does not exist");
    return mod(x, modulo);
  }
  function invertCt(a, prime) {
    if (prime <= _1n2)
      throw new Error("invertCt: expected prime modulus > 1, got " + prime);
    const an = mod(a, prime);
    if (an === _0n2)
      throw new Error("invertCt: expected non-zero number");
    const inverse = pow(an, prime - _2n, prime);
    if (mod(an * inverse, prime) !== _1n2)
      throw new Error("invertCt: does not exist");
    return inverse;
  }
  function assertIsSquare(Fp, root, n) {
    const F = Fp;
    if (!F.eql(F.sqr(root), n))
      throw new Error("Cannot find square root");
  }
  function aoddModulus(order, fnName) {
    if ((order & _1n2) === _0n2)
      throw new Error(fnName + ": expected odd modulus, got " + order);
  }
  function sqrt3mod4(Fp, n) {
    const F = Fp;
    const p1div4 = (F.ORDER + _1n2) / _4n;
    const root = F.pow(n, p1div4);
    assertIsSquare(F, root, n);
    return root;
  }
  function sqrt5mod8(Fp, n) {
    const F = Fp;
    const p5div8 = (F.ORDER - _5n) / _8n;
    const n2 = F.mul(n, _2n);
    const v = F.pow(n2, p5div8);
    const nv = F.mul(n, v);
    const i = F.mul(F.mul(nv, _2n), v);
    const root = F.mul(nv, F.sub(i, F.ONE));
    assertIsSquare(F, root, n);
    return root;
  }
  function sqrt9mod16(P) {
    const Fp_ = Field(P);
    const tn = tonelliShanks(P);
    const c1 = tn(Fp_, Fp_.neg(Fp_.ONE));
    const c2 = tn(Fp_, c1);
    const c3 = tn(Fp_, Fp_.neg(c1));
    const c4 = (P + _7n) / _16n;
    return ((Fp, n) => {
      const F = Fp;
      let tv1 = F.pow(n, c4);
      let tv2 = F.mul(tv1, c1);
      const tv3 = F.mul(tv1, c2);
      const tv4 = F.mul(tv1, c3);
      const e1 = F.eql(F.sqr(tv2), n);
      const e2 = F.eql(F.sqr(tv3), n);
      tv1 = F.cmov(tv1, tv2, e1);
      tv2 = F.cmov(tv4, tv3, e2);
      const e3 = F.eql(F.sqr(tv2), n);
      const root = F.cmov(tv1, tv2, e3);
      assertIsSquare(F, root, n);
      return root;
    });
  }
  function tonelliShanks(P) {
    if (P < _3n)
      throw new Error("sqrt is not defined for small field");
    aoddModulus(P, "tonelliShanks");
    let Q = P - _1n2;
    let S = 0;
    while (Q % _2n === _0n2) {
      Q /= _2n;
      S++;
    }
    let Z = _2n;
    const _Fp = Field(P);
    while (FpLegendre(_Fp, Z) === 1) {
      if (Z++ > 1e3)
        throw new Error("Cannot find square root: probably non-prime P");
    }
    if (S === 1)
      return sqrt3mod4;
    let cc = _Fp.pow(Z, Q);
    const Q1div2 = (Q + _1n2) / _2n;
    return function tonelliSlow(Fp, n) {
      const F = Fp;
      if (F.is0(n))
        return n;
      if (FpLegendre(F, n) !== 1)
        throw new Error("Cannot find square root");
      let M = S;
      let c = F.mul(F.ONE, cc);
      let t = F.pow(n, Q);
      let R = F.pow(n, Q1div2);
      while (!F.eql(t, F.ONE)) {
        if (F.is0(t))
          throw new Error("Cannot find square root: probably non-prime P");
        let i = 1;
        let t_tmp = F.sqr(t);
        while (!F.eql(t_tmp, F.ONE)) {
          i++;
          t_tmp = F.sqr(t_tmp);
          if (i === M)
            throw new Error("Cannot find square root");
        }
        const exponent = _1n2 << BigInt(M - i - 1);
        const b = F.pow(c, exponent);
        M = i;
        c = F.sqr(b);
        t = F.mul(t, c);
        R = F.mul(R, b);
      }
      return R;
    };
  }
  function FpSqrt(P) {
    aoddModulus(P, "Fp.sqrt");
    if (P % _4n === _3n)
      return sqrt3mod4;
    if (P % _8n === _5n)
      return sqrt5mod8;
    if (P % _16n === _9n)
      return sqrt9mod16(P);
    return tonelliShanks(P);
  }
  var FIELD_FIELDS = [
    "create",
    "isValid",
    "is0",
    "neg",
    "inv",
    "sqrt",
    "sqr",
    "eql",
    "add",
    "sub",
    "mul",
    "pow",
    "div",
    "addN",
    "subN",
    "mulN",
    "sqrN"
  ];
  function validateField(field) {
    aobject2(field, "field");
    if (typeof field.ORDER !== "bigint")
      throw new TypeError('param "ORDER" is invalid: expected bigint, got ' + typeof field.ORDER);
    asafenumber(field.BYTES, "BYTES");
    asafenumber(field.BITS, "BITS");
    for (const name of FIELD_FIELDS)
      afunction(field[name], "field." + name);
    if (field.BYTES < 1 || field.BITS < 1)
      throw new Error("invalid field: expected BYTES/BITS > 0");
    if (field.ORDER <= _1n2)
      throw new Error("invalid field: expected ORDER > 1, got " + field.ORDER);
    return field;
  }
  function FpInvertBatch(Fp, nums, passZero = false) {
    validateField(Fp);
    aarray(nums, "nums");
    abool2(passZero, "passZero");
    const F = Fp;
    const inverted = new Array(nums.length).fill(passZero ? F.ZERO : void 0);
    const multipliedAcc = nums.reduce((acc, num2, i) => {
      if (F.is0(num2))
        return acc;
      inverted[i] = acc;
      return F.mul(acc, num2);
    }, F.ONE);
    const invertedAcc = F.inv(multipliedAcc);
    nums.reduceRight((acc, num2, i) => {
      if (F.is0(num2))
        return acc;
      inverted[i] = F.mul(acc, inverted[i]);
      return F.mul(acc, num2);
    }, invertedAcc);
    return inverted;
  }
  function FpLegendre(Fp, n) {
    validateField(Fp);
    const F = Fp;
    aoddModulus(F.ORDER, "FpLegendre");
    const p1mod2 = (F.ORDER - _1n2) / _2n;
    const powered = F.pow(n, p1mod2);
    const yes = F.eql(powered, F.ONE);
    const zero = F.eql(powered, F.ZERO);
    const no = F.eql(powered, F.neg(F.ONE));
    if (!yes && !zero && !no)
      throw new Error("invalid Legendre symbol result");
    return yes ? 1 : zero ? 0 : -1;
  }
  function nLength(n, nBitLength) {
    if (nBitLength !== void 0)
      anumber2(nBitLength);
    if (n <= _0n2)
      throw new Error("invalid n length: expected positive n, got " + n);
    if (nBitLength !== void 0 && nBitLength < 1)
      throw new Error("invalid n length: expected positive bit length, got " + nBitLength);
    const bits = bitLen(n);
    if (nBitLength !== void 0 && nBitLength < bits)
      throw new Error(`invalid n length: expected nBitLength (${nBitLength}) >= bitLen(n) (${bits})`);
    const _nBitLength = nBitLength !== void 0 ? nBitLength : bits;
    const nByteLength = Math.ceil(_nBitLength / 8);
    return { nBitLength: _nBitLength, nByteLength };
  }
  var FIELD_SQRT = /* @__PURE__ */ new WeakMap();
  var _Field = class {
    constructor(ORDER, opts = {}) {
      __publicField(this, "ORDER");
      __publicField(this, "BITS");
      __publicField(this, "BYTES");
      __publicField(this, "isLE");
      __publicField(this, "ZERO", _0n2);
      __publicField(this, "ONE", _1n2);
      __publicField(this, "_lengths");
      __publicField(this, "_mod");
      if (ORDER <= _1n2)
        throw new Error("invalid field: expected ORDER > 1, got " + ORDER);
      let _nbitLength = void 0;
      this.isLE = false;
      if (opts != null && typeof opts === "object") {
        if (typeof opts.BITS === "number")
          _nbitLength = opts.BITS;
        if (typeof opts.sqrt === "function")
          Object.defineProperty(this, "sqrt", { value: opts.sqrt, enumerable: true });
        if (typeof opts.isLE === "boolean")
          this.isLE = opts.isLE;
        if (opts.allowedLengths)
          this._lengths = Object.freeze(opts.allowedLengths.slice());
        if (typeof opts.modFromBytes === "boolean")
          this._mod = opts.modFromBytes;
      }
      const { nBitLength, nByteLength } = nLength(ORDER, _nbitLength);
      if (nByteLength > 2048)
        throw new Error("invalid field: expected ORDER of <= 2048 bytes");
      this.ORDER = ORDER;
      this.BITS = nBitLength;
      this.BYTES = nByteLength;
      Object.freeze(this);
    }
    create(num2) {
      return mod(num2, this.ORDER);
    }
    isValid(num2) {
      if (typeof num2 !== "bigint")
        throw new TypeError("invalid field element: expected bigint, got " + typeof num2);
      return _0n2 <= num2 && num2 < this.ORDER;
    }
    is0(num2) {
      return num2 === _0n2;
    }
    // is valid and invertible
    isValidNot0(num2) {
      return !this.is0(num2) && this.isValid(num2);
    }
    isOdd(num2) {
      return (num2 & _1n2) === _1n2;
    }
    neg(num2) {
      return mod(-num2, this.ORDER);
    }
    eql(lhs, rhs) {
      return lhs === rhs;
    }
    sqr(num2) {
      return mod(num2 * num2, this.ORDER);
    }
    add(lhs, rhs) {
      return mod(lhs + rhs, this.ORDER);
    }
    sub(lhs, rhs) {
      return mod(lhs - rhs, this.ORDER);
    }
    mul(lhs, rhs) {
      return mod(lhs * rhs, this.ORDER);
    }
    pow(num2, power) {
      return pow(num2, power, this.ORDER);
    }
    div(lhs, rhs) {
      return mod(lhs * invert(rhs, this.ORDER), this.ORDER);
    }
    // Same as above, but doesn't normalize
    sqrN(num2) {
      return num2 * num2;
    }
    addN(lhs, rhs) {
      return lhs + rhs;
    }
    subN(lhs, rhs) {
      return lhs - rhs;
    }
    mulN(lhs, rhs) {
      return lhs * rhs;
    }
    inv(num2) {
      return invert(num2, this.ORDER);
    }
    sqrt(num2) {
      let sqrt = FIELD_SQRT.get(this);
      if (!sqrt)
        FIELD_SQRT.set(this, sqrt = FpSqrt(this.ORDER));
      return sqrt(this, num2);
    }
    toBytes(num2) {
      return this.isLE ? numberToBytesLE(num2, this.BYTES) : numberToBytesBE(num2, this.BYTES);
    }
    fromBytes(bytes, skipValidation = false) {
      abytes2(bytes);
      const { _lengths: allowedLengths, BYTES, isLE: isLE2, ORDER, _mod: modFromBytes } = this;
      if (allowedLengths) {
        if (bytes.length < 1 || !allowedLengths.includes(bytes.length) || bytes.length > BYTES) {
          throw new Error("Field.fromBytes: expected " + allowedLengths + " bytes, got " + bytes.length);
        }
        const padded = new Uint8Array(BYTES);
        padded.set(bytes, isLE2 ? 0 : padded.length - bytes.length);
        bytes = padded;
      }
      if (bytes.length !== BYTES)
        throw new Error("Field.fromBytes: expected " + BYTES + " bytes, got " + bytes.length);
      let scalar = isLE2 ? bytesToNumberLE(bytes) : bytesToNumberBE(bytes);
      if (modFromBytes)
        scalar = mod(scalar, ORDER);
      if (!skipValidation) {
        if (!this.isValid(scalar))
          throw new Error("invalid field element: outside of range 0..ORDER");
      }
      return scalar;
    }
    // TODO: we don't need it here, move out to separate fn
    invertBatch(lst) {
      return FpInvertBatch(this, lst, true);
    }
    // We can't move this out because Fp6, Fp12 implement it
    // and it's unclear what to return in there.
    cmov(a, b, condition) {
      abool2(condition, "condition");
      return condition ? b : a;
    }
  };
  function Field(ORDER, opts = {}) {
    Object.freeze(_Field.prototype);
    return new _Field(ORDER, opts);
  }
  function getFieldBytesLength(fieldOrder) {
    if (typeof fieldOrder !== "bigint")
      throw new Error("field order must be bigint");
    if (fieldOrder <= _1n2)
      throw new Error("field order must be greater than 1");
    const bitLength = bitLen(fieldOrder - _1n2);
    return Math.ceil(bitLength / 8);
  }
  function getMinHashLength(fieldOrder) {
    const length = getFieldBytesLength(fieldOrder);
    return length + Math.ceil(length / 2);
  }
  function mapHashToField(key, fieldOrder, isLE2 = false) {
    abytes2(key);
    const len = key.length;
    const fieldLen = getFieldBytesLength(fieldOrder);
    const minLen = Math.max(getMinHashLength(fieldOrder), 16);
    if (len < minLen || len > 1024)
      throw new Error("expected " + minLen + "-1024 bytes of input, got " + len);
    const num2 = isLE2 ? bytesToNumberLE(key) : bytesToNumberBE(key);
    const reduced = mod(num2, fieldOrder - _1n2) + _1n2;
    return isLE2 ? numberToBytesLE(reduced, fieldLen) : numberToBytesBE(reduced, fieldLen);
  }

  // node_modules/@noble/curves/abstract/curve.js
  var _0n3 = /* @__PURE__ */ BigInt(0);
  var _1n3 = /* @__PURE__ */ BigInt(1);
  var _4n2 = /* @__PURE__ */ BigInt(4);
  var BLIND_BYTES = 16;
  var BLIND_BITS = 128;
  var FW_WINDOW = 5;
  var TABLE_BYTES_MAX = /* @__PURE__ */ (() => 2 ** 31)();
  function validatePointCons(Point3) {
    const pc = Point3;
    if (typeof pc !== "function")
      throw new TypeError('"Point" expected constructor, got type=' + typeof Point3);
    afunction(pc.fromAffine, "Point.fromAffine");
    afunction(pc.fromBytes, "Point.fromBytes");
    afunction(pc.fromHex, "Point.fromHex");
    aobject2(pc.BASE, "Point.BASE");
    aobject2(pc.ZERO, "Point.ZERO");
    validateField(pc.Fp);
    validateField(pc.Fn);
  }
  function normalizeZ(c, points) {
    validatePointCons(c);
    validateMSMPoints(points, c);
    const invertedZs = FpInvertBatch(c.Fp, points.map((p) => p.Z));
    return points.map((p, i) => c.fromAffine(p.toAffine(invertedZs[i])));
  }
  function validateW(W, bits, min = 1) {
    if (!Number.isSafeInteger(W) || W < min || W > bits)
      throw new Error("invalid window size, expected [" + min + ".." + bits + "], got W=" + W);
  }
  function validateTableBytes(numPoints, fpBytes) {
    const bytes = numPoints * (4 * fpBytes + 128);
    if (bytes > TABLE_BYTES_MAX)
      throw new Error("invalid window size: table would need ~" + Math.ceil(bytes / 2 ** 20) + " MiB, max " + TABLE_BYTES_MAX / 2 ** 20 + " MiB");
  }
  function probeRandomBytes(randomBytes3, length) {
    if (randomBytes3 === void 0)
      return void 0;
    afunction(randomBytes3, "randomBytes");
    try {
      const probe = randomBytes3(length);
      if (!isBytes2(probe) || probe.length !== length)
        return void 0;
    } catch {
      return void 0;
    }
    return randomBytes3;
  }
  function validateMSMPoints(points, c) {
    aarray(points, "points");
    points.forEach((p, i) => {
      if (!(p instanceof c))
        throw new Error("invalid point at index " + i);
    });
  }
  function validateMSMScalars(scalars, field, maxScalar) {
    if (!Array.isArray(scalars))
      throw new Error("array of scalars expected");
    scalars.forEach((s, i) => {
      const ok = maxScalar === void 0 ? field.isValid(s) : isPosBig(s) && s < maxScalar;
      if (!ok)
        throw new Error("invalid scalar at index " + i);
    });
  }
  var pointWindowSizes = /* @__PURE__ */ new WeakMap();
  function getWindowSize(P) {
    return pointWindowSizes.get(P) || 1;
  }
  function oddMultiples(p, size) {
    const dbl = p.double();
    const t = [p];
    for (let j = 1; j < size; j++)
      t.push(t[j - 1].add(dbl));
    return t;
  }
  function wnafDigits(n, W) {
    const size = 2 ** W;
    const half = size / 2;
    const mask = BigInt(size - 1);
    const d = [];
    while (n > _0n3) {
      let w = 0;
      if (n & _1n3) {
        w = Number(n & mask);
        if (w >= half)
          w -= size;
        n -= BigInt(w);
      }
      d.push(w);
      n >>= _1n3;
    }
    return d;
  }
  function signedWindowDigits(n, W, windows) {
    const size = 2 ** W;
    const half = size / 2;
    const mask = BigInt(size - 1);
    const shiftBy = BigInt(W);
    const d = [];
    for (let w = 0; w < windows; w++) {
      let v = Number(n & mask);
      n >>= shiftBy;
      if (v > half) {
        v -= size;
        n += _1n3;
      }
      d.push(v);
    }
    if (n !== _0n3)
      throw new Error("invalid wnaf");
    return d;
  }
  function wnafWalk(zero, tables, digits) {
    let max = 0;
    for (const d of digits)
      max = Math.max(max, d.length);
    let acc = zero;
    for (let bit = max - 1; bit >= 0; bit--) {
      if (bit !== max - 1)
        acc = acc.double();
      for (let i = 0; i < digits.length; i++) {
        const w = digits[i][bit];
        if (w) {
          const item = tables[i][Math.abs(w) - 1 >> 1];
          acc = acc.add(w < 0 ? item.negate() : item);
        }
      }
    }
    return acc;
  }
  var ScalarMultiplier = class {
    // Parametrized with a given Point class (not individual point)
    constructor(Point3, randomBytes3) {
      __publicField(this, "Point");
      __publicField(this, "BASE");
      __publicField(this, "ZERO");
      __publicField(this, "randomBytes");
      __publicField(this, "wnafPrecomputes", /* @__PURE__ */ new WeakMap());
      __publicField(this, "baseCanBeBlinded");
      __publicField(this, "bits");
      validatePointCons(Point3);
      this.randomBytes = probeRandomBytes(randomBytes3, BLIND_BYTES);
      this.Point = Point3;
      this.BASE = Point3.BASE;
      this.ZERO = Point3.ZERO;
      this.bits = Point3.Fn.BITS;
    }
    /**
     * Creates a signed fixed-window wNAF precomputation table: for every window w, the
     * multiples `[1..2^(W−1)]⋅2^(w⋅W)⋅P`, flattened. All doublings are baked into the table,
     * so cached multiplication is additions-only. `windows = ceil(bits/W) + 1`: the extra
     * window absorbs the final carry of signed-digit recoding.
     * For a 256-bit curve and W=6, the table is 44⋅32 = 1408 points.
     * @param point - Point instance
     * @param W - window size
     * @param bits - scalar bitlength the table must cover
     */
    buildWnafTable(point, W, bits) {
      const windows = Math.ceil(bits / W) + 1;
      const half = 2 ** (W - 1);
      const comp = [];
      let base = point;
      for (let w = 0; w < windows; w++) {
        let acc = base;
        for (let i = 0; i < half; i++) {
          comp.push(acc);
          acc = acc.add(base);
        }
        base = comp[comp.length - 1].double();
      }
      return { W, bits, windows, comp };
    }
    /**
     * Implements ec multiplication using precomputed signed fixed-window wNAF tables.
     * Constant-time: fixed window count with one table addition per window — zero digits feed
     * the fake accumulator — and no doublings; the lookup scans the whole window slice.
     * Scalar bounds are validated by the public entry points ({@link ScalarMultiplier.mulCT},
     * {@link ScalarMultiplier.mulCTBlinded}, {@link ScalarMultiplier.mulUnsafe});
     * signedWindowDigits throws if `n` exceeds the table.
     * @returns real and fake (for const-time) points
     */
    wnafCachedCT(precomputes, n) {
      const { W, windows, comp } = precomputes;
      const half = 2 ** (W - 1);
      const digits = signedWindowDigits(n, W, windows);
      let p = this.ZERO;
      let f = this.BASE;
      for (let w = 0; w < windows; w++) {
        const digit = digits[w];
        const start = w * half;
        const idx = Math.abs(digit) - 1;
        let sel = comp[start];
        for (let i = 1; i < half; i++)
          sel = i === idx ? comp[start + i] : sel;
        const neg = sel.negate();
        if (digit === 0)
          f = f.add(comp[start]);
        else
          p = p.add(digit < 0 ? neg : sel);
      }
      return { p, f };
    }
    // Cache key is point identity plus (W, bits); at most two entries exist per point (public-width
    // `Fn.BITS` and blinded `Fn.BITS + BLIND_BITS`). Callers must not reuse the same point with
    // incompatible `transform(...)` layouts and expect a separate cache entry.
    getWnafPrecomputes(W, point, bits, transform) {
      let entries = this.wnafPrecomputes.get(point);
      let comp = entries?.find((entry) => entry.W === W && entry.bits === bits);
      if (!comp) {
        comp = this.buildWnafTable(point, W, bits);
        if (typeof transform === "function")
          comp = { ...comp, comp: transform(comp.comp) };
        if (!entries) {
          entries = [];
          this.wnafPrecomputes.set(point, entries);
        }
        entries.push(comp);
      }
      return comp;
    }
    assertPoint(point) {
      if (!(point instanceof this.Point))
        throw new TypeError('"point" expected Point instance, got type=' + typeof point);
    }
    // Shared prologue of the constant-time entry points. Rejects scalar 0: in key/signature-style
    // callers a zero scalar means broken upstream plumbing, and concrete Points already reject it.
    // Uses inRange instead of Fn.isValidNot0: validateField() only certifies the arithmetic subset.
    validateMulInput(point, scalar) {
      this.assertPoint(point);
      if (!inRange(scalar, _1n3, this.Point.Fn.ORDER))
        throw new Error("invalid scalar");
    }
    // Constant-time dispatch shared by mulCT / mulCTBlinded. Un-precomputed points (W===1, e.g.
    // ECDH peer keys) skip building a throwaway cached table in favor of a small fixed-window
    // multiply. `n` must be < 2^bits.
    runCT(point, n, bits, transform) {
      const W = getWindowSize(point);
      if (W === 1)
        return this.fixedWindowCT(point, n, bits);
      return this.wnafCachedCT(this.getWnafPrecomputes(W, point, bits, transform), n);
    }
    mulCT(point, scalar, transform) {
      this.validateMulInput(point, scalar);
      return this.runCT(point, scalar, this.bits, transform);
    }
    mulCTBlinded(point, scalar, transform) {
      this.validateMulInput(point, scalar);
      if (this.randomBytes === void 0)
        throw new Error("randomBytes is required for scalar blinding");
      const bits = this.Point.Fn.BITS + BLIND_BITS;
      const blind = this.randomBytes(BLIND_BYTES);
      if (!isBytes2(blind) || blind.length !== BLIND_BYTES)
        throw new Error("randomBytes returned invalid byte array");
      blind[0] = blind[0] & 63 | 128;
      const n = scalar + bytesToNumberBE(blind) * this.Point.Fn.ORDER;
      return this.runCT(point, n, bits, transform);
    }
    /**
     * Constant-time multiplication `n*point` for an un-precomputed point, via a small fixed window.
     * A cached wNAF table only pays off when reused; a flat 2^FW_WINDOW table (`size-1` adds) is
     * far cheaper to build for a single use. The point-operation sequence is independent of `n`:
     * build the table, then per window exactly FW_WINDOW doublings, a data-oblivious scan over
     * every table entry, and one addition (adds the identity when the window digit is 0 — never
     * skipped).
     *
     * `n` must be `< 2^bits`. Assumes complete addition (adding the identity costs the same as any
     * add), which holds for the Weierstrass/Edwards point types used here. The table is left in
     * projective form (no normalizeZ): normalizing this small a table costs more than the
     * mixed-add savings it would buy for a single multiply.
     * @returns real point `p`; `f` duplicates it only to match {@link wnafCachedCT}'s return shape
     * (this path needs no fake accumulator — its op-count is already scalar-independent).
     */
    fixedWindowCT(point, n, bits) {
      const W = FW_WINDOW;
      const size = 1 << W;
      const mask = bitMask(W);
      const table = new Array(size);
      table[0] = this.ZERO;
      for (let i = 1; i < size; i++)
        table[i] = table[i - 1].add(point);
      const windows = Math.ceil(bits / W);
      let acc = this.ZERO;
      for (let window = windows - 1; window >= 0; window--) {
        if (window !== windows - 1)
          for (let d = 0; d < W; d++)
            acc = acc.double();
        const digit = Number(n >> BigInt(window * W) & mask);
        let sel = table[0];
        for (let i = 1; i < size; i++)
          sel = i === digit ? table[i] : sel;
        acc = acc.add(sel);
      }
      return { p: acc, f: acc };
    }
    shouldBlind(point, cofactor) {
      if (this.randomBytes === void 0)
        return false;
      if (cofactor === _1n3)
        return true;
      if (point !== this.BASE)
        return false;
      if (this.baseCanBeBlinded === void 0)
        this.baseCanBeBlinded = this.mulUnsafe(this.BASE, this.Point.Fn.ORDER).is0();
      return this.baseCanBeBlinded;
    }
    mulSecret(point, scalar, cofactor, transform) {
      return this.shouldBlind(point, cofactor) ? this.mulCTBlinded(point, scalar, transform) : this.mulCT(point, scalar, transform);
    }
    mulUnsafe(point, scalar, transform) {
      this.assertPoint(point);
      if (!isPosBig(scalar))
        throw new Error("invalid scalar");
      const W = getWindowSize(point);
      if (W === 1 || scalar >= this.Point.Fn.ORDER)
        return mulAddUnsafe(this.Point, [point], [scalar], true);
      const precomputes = this.getWnafPrecomputes(W, point, this.bits, transform);
      return this.wnafCachedCT(precomputes, scalar).p;
    }
    // Remembers the window size used for precomputed wNAF multiplication of the given point
    // and drops any previously built tables. Usually only the base point is precomputed.
    // W=1 resets the point to the un-precomputed (table-less) paths.
    // W is additionally capped so tables stay under ~2 GiB ({@link TABLE_BYTES_MAX}).
    setWindowSize(point, W) {
      this.assertPoint(point);
      validateW(W, this.bits);
      const windows = Math.ceil((this.bits + BLIND_BITS) / W) + 1;
      validateTableBytes(windows * 2 ** (W - 1), this.Point.Fp.BYTES);
      pointWindowSizes.set(point, W);
      this.wnafPrecomputes.delete(point);
    }
    // True when a window size is set: tables themselves are built lazily on first multiply.
    hasWindowSize(point) {
      return getWindowSize(point) !== 1;
    }
  };
  function mulAddUnsafe(c, points, scalars, allowOversized = false) {
    validatePointCons(c);
    validateMSMPoints(points, c);
    abool2(allowOversized, "allowOversized");
    validateMSMScalars(scalars, c.Fn, allowOversized ? c.Fn.ORDER ** _4n2 : void 0);
    if (points.length !== scalars.length)
      throw new Error("arrays of points and scalars must have equal length");
    const tables = points.map((p) => oddMultiples(p, 4));
    const digits = scalars.map((n) => wnafDigits(n, 4));
    return wnafWalk(c.ZERO, tables, digits);
  }
  function createField(order, field, isLE2) {
    if (field) {
      if (field.ORDER !== order)
        throw new Error("Field.ORDER must match order: Fp == p, Fn == n");
      validateField(field);
      return field;
    } else {
      return Field(order, { isLE: isLE2 });
    }
  }
  function createCurveFields(type, CURVE, curveOpts = {}, FpFnLE) {
    if (type !== "weierstrass" && type !== "edwards")
      throw new Error('expected curve type "weierstrass" or "edwards"');
    if (FpFnLE === void 0)
      FpFnLE = type === "edwards";
    if (!CURVE || typeof CURVE !== "object")
      throw new Error(`expected valid ${type} CURVE object`);
    validateObject(curveOpts);
    for (const p of ["p", "n", "h"]) {
      const val = CURVE[p];
      if (!(isPosBig(val) && val !== _0n3))
        throw new Error(`CURVE.${p} must be positive bigint`);
    }
    const Fp = createField(CURVE.p, curveOpts.Fp, FpFnLE);
    const Fn2 = createField(CURVE.n, curveOpts.Fn, FpFnLE);
    const _b = type === "weierstrass" ? "b" : "d";
    const params = ["Gx", "Gy", "a", _b];
    for (const p of params) {
      if (!Fp.isValid(CURVE[p]))
        throw new Error(`CURVE.${p} must be valid field element of CURVE.Fp`);
    }
    CURVE = Object.freeze(Object.assign({}, CURVE));
    return { CURVE, Fp, Fn: Fn2 };
  }
  function createKeygen(randomSecretKey, getPublicKey) {
    return function keygen(seed) {
      const secretKey = randomSecretKey(seed);
      return { secretKey, publicKey: getPublicKey(secretKey) };
    };
  }

  // node_modules/@noble/hashes/hmac.js
  var _HMAC = class {
    constructor(hash, key) {
      __publicField(this, "oHash");
      __publicField(this, "iHash");
      __publicField(this, "blockLen");
      __publicField(this, "outputLen");
      __publicField(this, "canXOF", false);
      __publicField(this, "finished", false);
      __publicField(this, "destroyed", false);
      ahash(hash);
      abytes(key, void 0, "key");
      this.iHash = hash.create();
      if (typeof this.iHash.update !== "function")
        throw new Error("expected Hash instance");
      this.blockLen = this.iHash.blockLen;
      this.outputLen = this.iHash.outputLen;
      const blockLen = this.blockLen;
      const pad = new Uint8Array(blockLen);
      pad.set(key.length > blockLen ? hash.create().update(key).digest() : key);
      for (let i = 0; i < pad.length; i++)
        pad[i] ^= 54;
      this.iHash.update(pad);
      this.oHash = hash.create();
      for (let i = 0; i < pad.length; i++)
        pad[i] ^= 54 ^ 92;
      this.oHash.update(pad);
      clean(pad);
    }
    update(buf) {
      aexists(this);
      this.iHash.update(buf);
      return this;
    }
    digestInto(out) {
      aexists(this);
      aoutput(out, this);
      this.finished = true;
      const buf = out.subarray(0, this.outputLen);
      this.iHash.digestInto(buf);
      this.oHash.update(buf);
      this.oHash.digestInto(buf);
      this.destroy();
    }
    digest() {
      const out = new Uint8Array(this.oHash.outputLen);
      this.digestInto(out);
      return out;
    }
    _cloneInto(to) {
      to || (to = Object.create(Object.getPrototypeOf(this), {}));
      const { oHash, iHash, finished, destroyed, blockLen, outputLen, canXOF } = this;
      to = to;
      to.finished = finished;
      to.destroyed = destroyed;
      to.blockLen = blockLen;
      to.outputLen = outputLen;
      to.canXOF = canXOF;
      to.oHash = oHash._cloneInto(to.oHash);
      to.iHash = iHash._cloneInto(to.iHash);
      return to;
    }
    clone() {
      return this._cloneInto();
    }
    destroy() {
      this.destroyed = true;
      this.oHash.destroy();
      this.iHash.destroy();
    }
  };
  var hmac = /* @__PURE__ */ (() => {
    const hmac_ = ((hash, key, message) => new _HMAC(hash, key).update(message).digest());
    hmac_.create = (hash, key) => new _HMAC(hash, key);
    return hmac_;
  })();

  // node_modules/@noble/curves/abstract/der.js
  var _0n4 = /* @__PURE__ */ BigInt(0);
  var DERErr = class extends Error {
    constructor(m = "") {
      super(m);
    }
  };
  var _DER = {
    // asn.1 DER encoding utils
    Err: DERErr,
    // Basic building block is TLV (Tag-Length-Value)
    _tlv: {
      encode: (tag, data) => {
        const { Err: E } = _DER;
        asafenumber(tag, "tag");
        if (tag < 0 || tag > 255)
          throw new E("tlv.encode: wrong tag");
        astring(data, "data");
        if (data.length & 1)
          throw new E("tlv.encode: unpadded data");
        const dataLen = data.length / 2;
        const len = numberToHexUnpadded(dataLen);
        if (len.length / 2 & 128)
          throw new E("tlv.encode: long form length too big");
        const lenLen = dataLen > 127 ? numberToHexUnpadded(len.length / 2 | 128) : "";
        const t = numberToHexUnpadded(tag);
        return t + lenLen + len + data;
      },
      // v - value, l - left bytes (unparsed)
      decode(tag, data) {
        const { Err: E } = _DER;
        data = abytes2(data, void 0, "DER data");
        let pos = 0;
        if (tag < 0 || tag > 255)
          throw new E("tlv.decode: wrong tag");
        if (data.length < 2 || data[pos++] !== tag)
          throw new E("tlv.decode: wrong tlv");
        const first = data[pos++];
        const isLong = !!(first & 128);
        let length = 0;
        if (!isLong)
          length = first;
        else {
          const lenLen = first & 127;
          if (!lenLen)
            throw new E("tlv.decode(long): indefinite length not supported");
          if (lenLen > 4)
            throw new E("tlv.decode(long): byte length is too big");
          const lengthBytes = data.subarray(pos, pos + lenLen);
          if (lengthBytes.length !== lenLen)
            throw new E("tlv.decode: length bytes not complete");
          if (lengthBytes[0] === 0)
            throw new E("tlv.decode(long): zero leftmost byte");
          for (const b of lengthBytes)
            length = length << 8 | b;
          pos += lenLen;
          if (length < 128)
            throw new E("tlv.decode(long): not minimal encoding");
        }
        const v = data.subarray(pos, pos + length);
        if (v.length !== length)
          throw new E("tlv.decode: wrong value length");
        return { v, l: data.subarray(pos + length) };
      }
    },
    // https://crypto.stackexchange.com/a/57734 Leftmost bit of first byte is 'negative' flag,
    // since we always use positive integers here. It must always be empty:
    // - add zero byte if exists
    // - if next byte doesn't have a flag, leading zero is not allowed (minimal encoding)
    _int: {
      encode(num2) {
        const { Err: E } = _DER;
        abignumber(num2);
        if (num2 < _0n4)
          throw new E("integer: negative integers are not allowed");
        let hex2 = numberToHexUnpadded(num2);
        if (Number.parseInt(hex2[0], 16) & 8)
          hex2 = "00" + hex2;
        if (hex2.length & 1)
          throw new E("unexpected DER parsing assertion: unpadded hex");
        return hex2;
      },
      decode(data) {
        const { Err: E } = _DER;
        if (data.length < 1)
          throw new E("invalid signature integer: empty");
        if (data[0] & 128)
          throw new E("invalid signature integer: negative");
        if (data.length > 1 && data[0] === 0 && !(data[1] & 128))
          throw new E("invalid signature integer: unnecessary leading zero");
        return bytesToNumberBE(data);
      }
    },
    toSig(bytes, maxScalarBytes) {
      const { Err: E, _int: int, _tlv: tlv } = _DER;
      if (maxScalarBytes !== void 0) {
        asafenumber(maxScalarBytes, "maxScalarBytes");
        if (maxScalarBytes < 1)
          throw new E("invalid signature: maxScalarBytes must be positive");
      }
      const data = abytes2(bytes, void 0, "signature");
      const { v: seqBytes, l: seqLeftBytes } = tlv.decode(48, data);
      if (seqLeftBytes.length)
        throw new E("invalid signature: left bytes after parsing");
      const { v: rBytes, l: rLeftBytes } = tlv.decode(2, seqBytes);
      const { v: sBytes, l: sLeftBytes } = tlv.decode(2, rLeftBytes);
      if (sLeftBytes.length)
        throw new E("invalid signature: left bytes after parsing");
      if (maxScalarBytes !== void 0 && (rBytes.length > maxScalarBytes || sBytes.length > maxScalarBytes))
        throw new E("invalid signature: integer too large");
      return { r: int.decode(rBytes), s: int.decode(sBytes) };
    },
    hexFromSig(sig) {
      const { _tlv: tlv, _int: int } = _DER;
      validateObject(sig, { r: "bigint", s: "bigint" }, {}, "sig");
      const rs = tlv.encode(2, int.encode(sig.r));
      const ss = tlv.encode(2, int.encode(sig.s));
      const seq = rs + ss;
      return tlv.encode(48, seq);
    }
  };
  var DER = /* @__PURE__ */ (() => {
    Object.freeze(_DER._tlv);
    Object.freeze(_DER._int);
    return Object.freeze(_DER);
  })();

  // node_modules/@noble/curves/abstract/weierstrass.js
  var divNearest = (num2, den) => (num2 + (num2 >= 0 ? den : -den) / _2n2) / den;
  function _splitEndoScalar(k, basis, n) {
    aInRange("scalar", k, _0n5, n);
    const [[a1, b1], [a2, b2]] = basis;
    const c1 = divNearest(b2 * k, n);
    const c2 = divNearest(-b1 * k, n);
    let k1 = k - c1 * a1 - c2 * a2;
    let k2 = -c1 * b1 - c2 * b2;
    const k1neg = k1 < _0n5;
    const k2neg = k2 < _0n5;
    if (k1neg)
      k1 = -k1;
    if (k2neg)
      k2 = -k2;
    const MAX_NUM = bitMask(Math.ceil(bitLen(n) / 2)) + _1n4;
    if (k1 < _0n5 || k1 >= MAX_NUM || k2 < _0n5 || k2 >= MAX_NUM) {
      throw new Error("splitScalar (endomorphism): failed for k");
    }
    return { k1neg, k1, k2neg, k2 };
  }
  function validateSigFormat(format) {
    if (!["compact", "recovered", "der"].includes(format))
      throw new Error('Signature format must be "compact", "recovered", or "der"');
    return format;
  }
  function validateSigOpts(opts, def) {
    validateObject(opts);
    const optsn = {};
    for (let optName of Object.keys(def)) {
      optsn[optName] = opts[optName] === void 0 ? def[optName] : opts[optName];
    }
    abool2(optsn.lowS, "lowS");
    abool2(optsn.prehash, "prehash");
    if (optsn.format !== void 0)
      validateSigFormat(optsn.format);
    return optsn;
  }
  var _0n5 = /* @__PURE__ */ BigInt(0);
  var _1n4 = /* @__PURE__ */ BigInt(1);
  var _2n2 = /* @__PURE__ */ BigInt(2);
  var _3n2 = /* @__PURE__ */ BigInt(3);
  var _4n3 = /* @__PURE__ */ BigInt(4);
  function weierstrass(params, extraOpts = {}) {
    const validated = createCurveFields("weierstrass", params, extraOpts);
    const Fp = validated.Fp;
    const Fn2 = validated.Fn;
    let CURVE = validated.CURVE;
    const { h: cofactor, n: CURVE_ORDER } = CURVE;
    validateObject(extraOpts, {}, {
      allowInfinityPoint: "boolean",
      clearCofactor: "function",
      isTorsionFree: "function",
      fromBytes: "function",
      toBytes: "function",
      endo: "object",
      randomBytes: "function"
    });
    const { endo: endoOpts, allowInfinityPoint, clearCofactor, isTorsionFree, fromBytes, toBytes } = extraOpts;
    const randomBytes3 = extraOpts.randomBytes === void 0 ? randomBytes2 : extraOpts.randomBytes;
    if (endoOpts) {
      if (!Fp.is0(CURVE.a) || typeof endoOpts.beta !== "bigint" || !Array.isArray(endoOpts.basises)) {
        throw new Error('invalid endo: expected "beta": bigint and "basises": array');
      }
    }
    const endo = endoOpts ? {
      beta: endoOpts.beta,
      basises: endoOpts.basises.map((basis) => [...basis])
    } : void 0;
    const lengths = getWLengths(Fp, Fn2);
    function assertCompressionIsSupported() {
      if (!Fp.isOdd)
        throw new Error("compression is not supported: Field does not have .isOdd()");
    }
    function pointToBytes2(_c, point, isCompressed) {
      if (point.is0()) {
        if (!allowInfinityPoint)
          throw new Error("bad point: ZERO");
        return Uint8Array.of(0);
      }
      const { x, y } = point.toAffine();
      const bx = Fp.toBytes(x);
      abool2(isCompressed, "isCompressed");
      if (isCompressed) {
        assertCompressionIsSupported();
        const hasEvenY = !Fp.isOdd(y);
        return concatBytes2(pprefix(hasEvenY), bx);
      } else {
        return concatBytes2(Uint8Array.of(4), bx, Fp.toBytes(y));
      }
    }
    function pointFromBytes(bytes) {
      abytes2(bytes, void 0, "Point");
      const { publicKey: comp, publicKeyUncompressed: uncomp } = lengths;
      const length = bytes.length;
      const head = bytes[0];
      const tail = bytes.subarray(1);
      if (allowInfinityPoint && length === 1 && head === 0)
        return { x: Fp.ZERO, y: Fp.ZERO };
      if (length === comp && (head === 2 || head === 3)) {
        const x = Fp.fromBytes(tail);
        if (!Fp.isValid(x))
          throw new Error("bad point: is not on curve, wrong x");
        const y2 = weierstrassEquation(x);
        let y;
        try {
          y = Fp.sqrt(y2);
        } catch (sqrtError) {
          const err = sqrtError instanceof Error ? ": " + sqrtError.message : "";
          throw new Error("bad point: is not on curve, sqrt error" + err);
        }
        assertCompressionIsSupported();
        const evenY = Fp.isOdd(y);
        const evenH = (head & 1) === 1;
        if (evenH !== evenY)
          y = Fp.neg(y);
        return { x, y };
      } else if (length === uncomp && head === 4) {
        const L = Fp.BYTES;
        const x = Fp.fromBytes(tail.subarray(0, L));
        const y = Fp.fromBytes(tail.subarray(L, L * 2));
        if (!isValidXY(x, y))
          throw new Error("bad point: is not on curve");
        return { x, y };
      } else {
        throw new Error(`bad point: got length ${length}, expected compressed=${comp} or uncompressed=${uncomp}`);
      }
    }
    const encodePoint = toBytes === void 0 ? pointToBytes2 : toBytes;
    const decodePoint = fromBytes === void 0 ? pointFromBytes : fromBytes;
    const b3 = Fp.mul(CURVE.b, _3n2);
    const mulA = Fp.is0(CURVE.a) ? (_) => Fp.ZERO : (x) => Fp.mul(CURVE.a, x);
    function weierstrassEquation(x) {
      const x2 = Fp.sqr(x);
      const x3 = Fp.mul(x2, x);
      return Fp.add(Fp.add(x3, Fp.mul(x, CURVE.a)), CURVE.b);
    }
    function isValidXY(x, y) {
      const left = Fp.sqr(y);
      const right = weierstrassEquation(x);
      return Fp.eql(left, right);
    }
    if (!isValidXY(CURVE.Gx, CURVE.Gy))
      throw new Error("bad curve params: generator point");
    const _4a3 = Fp.mul(Fp.pow(CURVE.a, _3n2), _4n3);
    const _27b2 = Fp.mul(Fp.sqr(CURVE.b), BigInt(27));
    if (Fp.is0(Fp.add(_4a3, _27b2)))
      throw new Error("bad curve params: a or b");
    function acoord(title, n, banZero = false) {
      if (!Fp.isValid(n) || banZero && Fp.is0(n))
        throw new Error(`bad point coordinate ${title}`);
      return typeof n === "object" && n !== null ? Fp.create(n) : n;
    }
    function aprjpoint(other) {
      if (!(other instanceof Point3))
        throw new Error("Weierstrass Point expected");
    }
    function splitEndoScalarN(k) {
      if (!endo || !endo.basises)
        throw new Error("no endo");
      return _splitEndoScalar(k, endo.basises, Fn2.ORDER);
    }
    function pushWnafPair(points, scalars, p, k) {
      if (!Fn2.isValid(k))
        throw new RangeError("invalid scalar: out of range");
      if (endo) {
        const { k1neg, k1, k2neg, k2 } = splitEndoScalarN(k);
        const psi = new Point3(Fp.mul(p.X, endo.beta), p.Y, p.Z);
        points.push(k1neg ? p.negate() : p, k2neg ? psi.negate() : psi);
        scalars.push(k1, k2);
      } else {
        points.push(p);
        scalars.push(k);
      }
    }
    const validityCache = /* @__PURE__ */ new WeakSet();
    const _Point = class _Point {
      /** Does NOT validate if the point is valid. Use `.assertValidity()`. */
      constructor(X, Y, Z) {
        __publicField(this, "X");
        __publicField(this, "Y");
        __publicField(this, "Z");
        this.X = acoord("x", X);
        this.Y = acoord("y", Y, true);
        this.Z = acoord("z", Z);
        Object.freeze(this);
      }
      static CURVE() {
        return CURVE;
      }
      /** Does NOT validate if the point is valid. Use `.assertValidity()`. */
      static fromAffine(p) {
        const { x, y } = p || {};
        if (!p || !Fp.isValid(x) || !Fp.isValid(y))
          throw new Error("invalid affine point");
        if (p instanceof _Point)
          throw new Error("projective point not allowed");
        if (Fp.is0(x) && Fp.is0(y))
          return _Point.ZERO;
        return new _Point(x, y, Fp.ONE);
      }
      static fromBytes(bytes) {
        const P = _Point.fromAffine(decodePoint(abytes2(bytes, void 0, "point")));
        P.assertValidity();
        return P;
      }
      static fromHex(hex2) {
        return _Point.fromBytes(hexToBytes2(hex2));
      }
      get x() {
        return this.toAffine().x;
      }
      get y() {
        return this.toAffine().y;
      }
      /**
       * @param isLazy - true will defer table computation until the first multiplication
       */
      precompute(windowSize = 6, isLazy = true) {
        wnaf.setWindowSize(this, windowSize);
        if (!isLazy)
          this.multiply(_3n2);
        return this;
      }
      // TODO: return `this`
      /** A point on curve is valid if it conforms to equation. */
      assertValidity() {
        const p = this;
        if (p.is0()) {
          if (allowInfinityPoint && Fp.is0(p.X) && Fp.eql(p.Y, Fp.ONE) && Fp.is0(p.Z))
            return;
          throw new Error("bad point: ZERO");
        }
        if (validityCache.has(p))
          return;
        const { x, y } = p.toAffine();
        if (!Fp.isValid(x) || !Fp.isValid(y))
          throw new Error("bad point: x or y not field elements");
        if (!isValidXY(x, y))
          throw new Error("bad point: equation left != right");
        if (!p.isTorsionFree())
          throw new Error("bad point: not in prime-order subgroup");
        validityCache.add(p);
      }
      hasEvenY() {
        const { y } = this.toAffine();
        if (!Fp.isOdd)
          throw new Error("Field doesn't support isOdd");
        return !Fp.isOdd(y);
      }
      /** Compare one point to another. */
      equals(other) {
        aprjpoint(other);
        const { X: X1, Y: Y1, Z: Z1 } = this;
        const { X: X2, Y: Y2, Z: Z2 } = other;
        const U1 = Fp.eql(Fp.mul(X1, Z2), Fp.mul(X2, Z1));
        const U2 = Fp.eql(Fp.mul(Y1, Z2), Fp.mul(Y2, Z1));
        return U1 && U2;
      }
      /** Flips point to one corresponding to (x, -y) in Affine coordinates. */
      negate() {
        return new _Point(this.X, Fp.neg(this.Y), this.Z);
      }
      // Renes-Costello-Batina exception-free doubling formula.
      // There is 30% faster Jacobian formula, but it is not complete.
      // https://eprint.iacr.org/2015/1060, algorithm 3
      // Cost: 8M + 3S + 3*a + 2*b3 + 15add.
      double() {
        const { X: X1, Y: Y1, Z: Z1 } = this;
        let X3 = Fp.ZERO, Y3 = Fp.ZERO, Z3 = Fp.ZERO;
        let t0 = Fp.mul(X1, X1);
        let t1 = Fp.mul(Y1, Y1);
        let t2 = Fp.mul(Z1, Z1);
        let t3 = Fp.mul(X1, Y1);
        t3 = Fp.add(t3, t3);
        Z3 = Fp.mul(X1, Z1);
        Z3 = Fp.add(Z3, Z3);
        X3 = mulA(Z3);
        Y3 = Fp.mul(b3, t2);
        Y3 = Fp.add(X3, Y3);
        X3 = Fp.sub(t1, Y3);
        Y3 = Fp.add(t1, Y3);
        Y3 = Fp.mul(X3, Y3);
        X3 = Fp.mul(t3, X3);
        Z3 = Fp.mul(b3, Z3);
        t2 = mulA(t2);
        t3 = Fp.sub(t0, t2);
        t3 = mulA(t3);
        t3 = Fp.add(t3, Z3);
        Z3 = Fp.add(t0, t0);
        t0 = Fp.add(Z3, t0);
        t0 = Fp.add(t0, t2);
        t0 = Fp.mul(t0, t3);
        Y3 = Fp.add(Y3, t0);
        t2 = Fp.mul(Y1, Z1);
        t2 = Fp.add(t2, t2);
        t0 = Fp.mul(t2, t3);
        X3 = Fp.sub(X3, t0);
        Z3 = Fp.mul(t2, t1);
        Z3 = Fp.add(Z3, Z3);
        Z3 = Fp.add(Z3, Z3);
        return new _Point(X3, Y3, Z3);
      }
      // Renes-Costello-Batina exception-free addition formula.
      // There is 30% faster Jacobian formula, but it is not complete.
      // https://eprint.iacr.org/2015/1060, algorithm 1
      // Cost: 12M + 0S + 3*a + 3*b3 + 23add.
      add(other) {
        aprjpoint(other);
        const { X: X1, Y: Y1, Z: Z1 } = this;
        const { X: X2, Y: Y2, Z: Z2 } = other;
        let X3 = Fp.ZERO, Y3 = Fp.ZERO, Z3 = Fp.ZERO;
        let t0 = Fp.mul(X1, X2);
        let t1 = Fp.mul(Y1, Y2);
        let t2 = Fp.mul(Z1, Z2);
        let t3 = Fp.add(X1, Y1);
        let t4 = Fp.add(X2, Y2);
        t3 = Fp.mul(t3, t4);
        t4 = Fp.add(t0, t1);
        t3 = Fp.sub(t3, t4);
        t4 = Fp.add(X1, Z1);
        let t5 = Fp.add(X2, Z2);
        t4 = Fp.mul(t4, t5);
        t5 = Fp.add(t0, t2);
        t4 = Fp.sub(t4, t5);
        t5 = Fp.add(Y1, Z1);
        X3 = Fp.add(Y2, Z2);
        t5 = Fp.mul(t5, X3);
        X3 = Fp.add(t1, t2);
        t5 = Fp.sub(t5, X3);
        Z3 = mulA(t4);
        X3 = Fp.mul(b3, t2);
        Z3 = Fp.add(X3, Z3);
        X3 = Fp.sub(t1, Z3);
        Z3 = Fp.add(t1, Z3);
        Y3 = Fp.mul(X3, Z3);
        t1 = Fp.add(t0, t0);
        t1 = Fp.add(t1, t0);
        t2 = mulA(t2);
        t4 = Fp.mul(b3, t4);
        t1 = Fp.add(t1, t2);
        t2 = Fp.sub(t0, t2);
        t2 = mulA(t2);
        t4 = Fp.add(t4, t2);
        t0 = Fp.mul(t1, t4);
        Y3 = Fp.add(Y3, t0);
        t0 = Fp.mul(t5, t4);
        X3 = Fp.mul(t3, X3);
        X3 = Fp.sub(X3, t0);
        t0 = Fp.mul(t3, t1);
        Z3 = Fp.mul(t5, Z3);
        Z3 = Fp.add(Z3, t0);
        return new _Point(X3, Y3, Z3);
      }
      subtract(other) {
        aprjpoint(other);
        return this.add(other.negate());
      }
      is0() {
        return this.equals(_Point.ZERO);
      }
      /**
       * Constant time multiplication.
       * Uses precomputed tables (signed fixed-window wNAF) when available.
       * Uses scalar blinding and avoids endomorphism splitting in the secret-scalar path.
       * @param scalar - by which the point would be multiplied
       * @returns New point
       */
      multiply(scalar) {
        if (!Fn2.isValidNot0(scalar))
          throw new RangeError("invalid scalar: out of range");
        const { p, f } = wnaf.mulSecret(this, scalar, cofactor, normalize2);
        return normalize2([p, f])[0];
      }
      /**
       * Non-constant-time multiplication. Uses width-4 wNAF with GLV endomorphism splitting
       * when available (two half-width scalars sharing one halved doubling chain).
       * It's faster, but should only be used when you don't care about
       * an exposed secret key e.g. sig verification, which works over *public* keys.
       */
      multiplyUnsafe(scalar) {
        const p = this;
        const sc = scalar;
        if (!Fn2.isValid(sc))
          throw new RangeError("invalid scalar: out of range");
        if (sc === _0n5 || p.is0())
          return _Point.ZERO;
        if (sc === _1n4)
          return p;
        if (wnaf.hasWindowSize(this))
          return wnaf.mulUnsafe(p, sc, normalize2);
        const points = [];
        const scalars = [];
        pushWnafPair(points, scalars, p, sc);
        return mulAddUnsafe(_Point, points, scalars);
      }
      /**
       * Non-constant-time double-scalar multiplication `a⋅this + b⋅other` (Strauss–Shamir).
       * Both walks share one doubling chain via {@link mulAddUnsafe}, and GLV endomorphism
       * (when available) halves the chain again by splitting each scalar into two half-width
       * parts. Used by ECDSA verification and public-key recovery for `R = u1⋅G + u2⋅P`.
       * Only for public scalars.
       */
      mulAddUnsafe(a, other, b) {
        aprjpoint(other);
        const points = [];
        const scalars = [];
        pushWnafPair(points, scalars, this, a);
        pushWnafPair(points, scalars, other, b);
        return mulAddUnsafe(_Point, points, scalars);
      }
      /**
       * Converts Projective point to affine (x, y) coordinates.
       * (X, Y, Z) ∋ (x=X/Z, y=Y/Z).
       * @param invertedZ - Z^-1 (inverted zero) - optional, precomputation is useful for invertBatch
       */
      toAffine(invertedZ) {
        const p = this;
        let iz = invertedZ;
        if (iz != null && !Fp.isValid(iz))
          throw new RangeError('"invertedZ" expected valid field element');
        const { X, Y, Z } = p;
        if (Fp.eql(Z, Fp.ONE))
          return { x: X, y: Y };
        const is0 = p.is0();
        if (iz == null)
          iz = is0 ? Fp.ONE : Fp.inv(Z);
        const x = Fp.mul(X, iz);
        const y = Fp.mul(Y, iz);
        const zz = Fp.mul(Z, iz);
        if (is0)
          return { x: Fp.ZERO, y: Fp.ZERO };
        if (!Fp.eql(zz, Fp.ONE))
          throw new Error("invZ was invalid");
        return { x, y };
      }
      /**
       * Checks whether Point is free of torsion elements (is in prime subgroup).
       * Always torsion-free for cofactor=1 curves.
       */
      isTorsionFree() {
        if (cofactor === _1n4)
          return true;
        if (isTorsionFree)
          return isTorsionFree(_Point, this);
        return wnaf.mulUnsafe(this, CURVE_ORDER).is0();
      }
      clearCofactor() {
        if (cofactor === _1n4)
          return this;
        if (clearCofactor)
          return clearCofactor(_Point, this);
        return this.multiplyUnsafe(cofactor);
      }
      isSmallOrder() {
        if (cofactor === _1n4)
          return this.is0();
        return this.clearCofactor().is0();
      }
      toBytes(isCompressed = true) {
        abool2(isCompressed, "isCompressed");
        this.assertValidity();
        return encodePoint(_Point, this, isCompressed);
      }
      toHex(isCompressed = true) {
        return bytesToHex2(this.toBytes(isCompressed));
      }
      toString() {
        return `<Point ${this.is0() ? "ZERO" : this.toHex()}>`;
      }
    };
    __publicField(_Point, "BASE", new _Point(CURVE.Gx, CURVE.Gy, Fp.ONE));
    __publicField(_Point, "ZERO", new _Point(Fp.ZERO, Fp.ONE, Fp.ZERO));
    __publicField(_Point, "Fp", Fp);
    __publicField(_Point, "Fn", Fn2);
    let Point3 = _Point;
    const normalize2 = (points) => normalizeZ(Point3, points);
    const wnaf = new ScalarMultiplier(Point3, randomBytes3);
    if (wnaf.bits >= 6)
      Point3.BASE.precompute(6);
    Object.freeze(Point3.prototype);
    Object.freeze(Point3);
    return Point3;
  }
  function pprefix(hasEvenY) {
    return Uint8Array.of(hasEvenY ? 2 : 3);
  }
  function getWLengths(Fp, Fn2) {
    return {
      secretKey: Fn2.BYTES,
      publicKey: 1 + Fp.BYTES,
      publicKeyUncompressed: 1 + 2 * Fp.BYTES,
      publicKeyHasPrefix: true,
      // Raw compact `(r || s)` signature width; DER and recovered signatures use
      // different lengths outside this helper.
      signature: 2 * Fn2.BYTES
    };
  }
  function ecdh(Point3, ecdhOpts = {}) {
    validatePointCons(Point3);
    const { Fn: Fn2 } = Point3;
    const randomBytes_ = ecdhOpts.randomBytes === void 0 ? randomBytes2 : ecdhOpts.randomBytes;
    const lengths = Object.assign(getWLengths(Point3.Fp, Fn2), {
      seed: Math.max(getMinHashLength(Fn2.ORDER), 16)
    });
    function isValidSecretKey(secretKey) {
      try {
        const num2 = Fn2.fromBytes(secretKey);
        return Fn2.isValidNot0(num2);
      } catch (error) {
        return false;
      }
    }
    function isValidPublicKey(publicKey, isCompressed) {
      const { publicKey: comp, publicKeyUncompressed } = lengths;
      try {
        const l = publicKey.length;
        if (isCompressed === true && l !== comp)
          return false;
        if (isCompressed === false && l !== publicKeyUncompressed)
          return false;
        return !Point3.fromBytes(publicKey).is0();
      } catch (error) {
        return false;
      }
    }
    function randomSecretKey(seed) {
      seed = seed === void 0 ? randomBytes_(lengths.seed) : seed;
      return mapHashToField(abytes2(seed, lengths.seed, "seed"), Fn2.ORDER);
    }
    function getPublicKey(secretKey, isCompressed = true) {
      return Point3.BASE.multiply(Fn2.fromBytes(secretKey)).toBytes(isCompressed);
    }
    function isProbPub(item) {
      const { secretKey, publicKey, publicKeyUncompressed } = lengths;
      const allowedLengths = Fn2._lengths;
      if (!isBytes2(item))
        return void 0;
      const l = abytes2(item, void 0, "key").length;
      const isPub = l === publicKey || l === publicKeyUncompressed;
      const isSec = l === secretKey || !!allowedLengths?.includes(l);
      if (isPub && isSec)
        return void 0;
      return isPub;
    }
    function getSharedSecret(secretKeyA, publicKeyB, isCompressed = true) {
      if (isProbPub(secretKeyA) === true)
        throw new Error("first arg must be private key");
      if (isProbPub(publicKeyB) === false)
        throw new Error("second arg must be public key");
      const s = Fn2.fromBytes(secretKeyA);
      const b = Point3.fromBytes(publicKeyB);
      if (b.is0())
        throw new Error("invalid public key: point at infinity");
      return b.multiply(s).toBytes(isCompressed);
    }
    const utils2 = {
      isValidSecretKey,
      isValidPublicKey,
      randomSecretKey
    };
    const keygen = createKeygen(randomSecretKey, getPublicKey);
    Object.freeze(utils2);
    Object.freeze(lengths);
    return Object.freeze({ getPublicKey, getSharedSecret, keygen, Point: Point3, utils: utils2, lengths });
  }
  function ecdsa(Point3, hash, ecdsaOpts = {}) {
    validatePointCons(Point3);
    const hash_ = hash;
    ahash(hash_);
    validateObject(ecdsaOpts, {}, {
      hmac: "function",
      lowS: "boolean",
      randomBytes: "function",
      bits2int: "function",
      bits2int_modN: "function"
    });
    const opts = Object.assign({}, ecdsaOpts);
    const randomBytes3 = opts.randomBytes === void 0 ? randomBytes2 : opts.randomBytes;
    const hmac2 = opts.hmac === void 0 ? (key, msg) => hmac(hash_, key, msg) : opts.hmac;
    const { Fp, Fn: Fn2 } = Point3;
    const { ORDER: CURVE_ORDER, BITS: fnBits } = Fn2;
    const blindLength = getMinHashLength(CURVE_ORDER);
    const csprng = probeRandomBytes(randomBytes3, blindLength);
    const { keygen, getPublicKey, getSharedSecret, utils: utils2, lengths } = ecdh(Point3, opts);
    const defaultSigOpts = {
      prehash: true,
      lowS: typeof opts.lowS === "boolean" ? opts.lowS : true,
      format: "compact",
      extraEntropy: false
    };
    const hasLargeRecoveryLifts = CURVE_ORDER * _2n2 + _1n4 < Fp.ORDER;
    function isBiggerThanHalfOrder(number) {
      const HALF = CURVE_ORDER >> _1n4;
      return number > HALF;
    }
    function validateRS(title, num2) {
      if (!Fn2.isValidNot0(num2))
        throw new Error(`invalid signature ${title}: out of range 1..Point.Fn.ORDER`);
      return num2;
    }
    function assertFieldSignIsSupported() {
      if (!Fp.isOdd)
        throw new Error("Field doesn't support isOdd");
    }
    function getRecoveryBit(x, y, r) {
      assertFieldSignIsSupported();
      return (x === r ? 0 : 2) | Number(Fp.isOdd(y));
    }
    function assertRecoverableCurve() {
      if (hasLargeRecoveryLifts)
        throw new Error('"recovered" sig type is not supported for cofactor >2 curves');
    }
    function validateSigLength(bytes, format) {
      validateSigFormat(format);
      const size = lengths.signature;
      const sizer = format === "compact" ? size : format === "recovered" ? size + 1 : void 0;
      return abytes2(bytes, sizer);
    }
    class Signature {
      constructor(r, s, recovery) {
        __publicField(this, "r");
        __publicField(this, "s");
        __publicField(this, "recovery");
        this.r = validateRS("r", r);
        this.s = validateRS("s", s);
        if (recovery != null) {
          assertRecoverableCurve();
          if (![0, 1, 2, 3].includes(recovery))
            throw new Error("invalid recovery id");
          this.recovery = recovery;
        }
        Object.freeze(this);
      }
      static fromBytes(bytes, format = defaultSigOpts.format) {
        validateSigLength(bytes, format);
        let recid;
        if (format === "der") {
          if (bytes.length > 2 * Fn2.BYTES + 16)
            throw new DER.Err("invalid signature: DER signature too long");
          const { r: r2, s: s2 } = DER.toSig(abytes2(bytes), Fn2.BYTES + 1);
          return new Signature(r2, s2);
        }
        if (format === "recovered") {
          recid = bytes[0];
          format = "compact";
          bytes = bytes.subarray(1);
        }
        const L = lengths.signature / 2;
        const r = bytes.subarray(0, L);
        const s = bytes.subarray(L, L * 2);
        return new Signature(Fn2.fromBytes(r), Fn2.fromBytes(s), recid);
      }
      static fromHex(hex2, format) {
        return this.fromBytes(hexToBytes2(hex2), format);
      }
      assertRecovery() {
        const { recovery } = this;
        if (recovery == null)
          throw new Error("invalid recovery id: must be present");
        return recovery;
      }
      addRecoveryBit(recovery) {
        return new Signature(this.r, this.s, recovery);
      }
      // Unlike the top-level helper below, this method expects a digest that has
      // already been hashed to the curve's message representative.
      recoverPublicKey(messageHash) {
        const { r, s } = this;
        const recovery = this.assertRecovery();
        const radj = recovery === 2 || recovery === 3 ? r + CURVE_ORDER : r;
        if (!Fp.isValid(radj))
          throw new Error("invalid recovery id: sig.r+curve.n != R.x");
        const x = Fp.toBytes(radj);
        const R = Point3.fromBytes(concatBytes2(pprefix((recovery & 1) === 0), x));
        const ir = Fn2.inv(radj);
        const h = bits2int_modN(abytes2(messageHash, void 0, "msgHash"));
        const u1 = Fn2.create(-h * ir);
        const u2 = Fn2.create(s * ir);
        const Q = Point3.BASE.mulAddUnsafe(u1, R, u2);
        if (Q.is0())
          throw new Error("invalid recovery: point at infinify");
        Q.assertValidity();
        return Q;
      }
      // Signatures should be low-s, to prevent malleability.
      hasHighS() {
        return isBiggerThanHalfOrder(this.s);
      }
      toBytes(format = defaultSigOpts.format) {
        validateSigFormat(format);
        if (format === "der")
          return hexToBytes2(DER.hexFromSig(this));
        const { r, s } = this;
        const rb = Fn2.toBytes(r);
        const sb = Fn2.toBytes(s);
        if (format === "recovered") {
          assertRecoverableCurve();
          return concatBytes2(Uint8Array.of(this.assertRecovery()), rb, sb);
        }
        return concatBytes2(rb, sb);
      }
      toHex(format) {
        return bytesToHex2(this.toBytes(format));
      }
    }
    Object.freeze(Signature.prototype);
    Object.freeze(Signature);
    const bits2int = opts.bits2int === void 0 ? function bits2int_def(bytes) {
      if (bytes.length > 8192)
        throw new Error("input is too large");
      const num2 = bytesToNumberBE(bytes);
      const delta = bytes.length * 8 - fnBits;
      return delta > 0 ? num2 >> BigInt(delta) : num2;
    } : opts.bits2int;
    const bits2int_modN = opts.bits2int_modN === void 0 ? function bits2int_modN_def(bytes) {
      return Fn2.create(bits2int(bytes));
    } : opts.bits2int_modN;
    const ORDER_MASK = bitMask(fnBits);
    function int2octets(num2) {
      aInRange("num < 2^" + fnBits, num2, _0n5, ORDER_MASK);
      return Fn2.toBytes(num2);
    }
    function validateMsgAndHash(message, prehash) {
      abytes2(message, void 0, "message");
      return prehash ? abytes2(hash_(message), void 0, "prehashed message") : message;
    }
    function prepSig(message, secretKey, opts2) {
      const { lowS, prehash, extraEntropy } = validateSigOpts(opts2, defaultSigOpts);
      message = validateMsgAndHash(message, prehash);
      const h1int = bits2int_modN(message);
      const d = Fn2.fromBytes(secretKey);
      if (!Fn2.isValidNot0(d))
        throw new Error("invalid private key");
      const seedArgs = [int2octets(d), int2octets(h1int)];
      if (extraEntropy != null && extraEntropy !== false) {
        const e = extraEntropy === true ? randomBytes3(lengths.secretKey) : extraEntropy;
        seedArgs.push(abytes2(e, void 0, "extraEntropy"));
      }
      const seed = concatBytes2(...seedArgs);
      const m = h1int;
      function k2sig(kBytes) {
        const k = bits2int(kBytes);
        if (!Fn2.isValidNot0(k))
          return;
        const q = Point3.BASE.multiply(k).toAffine();
        const r = Fn2.create(q.x);
        if (r === _0n5)
          return;
        let s;
        if (csprng !== void 0) {
          const b = bytesToNumberBE(mapHashToField(csprng(blindLength), CURVE_ORDER));
          const ibk = Fn2.inv(Fn2.mul(b, k));
          const bm = Fn2.mul(b, m);
          const bd = Fn2.mul(b, d);
          s = Fn2.create(ibk * Fn2.create(bm + bd * r));
        } else {
          const ik = invertCt(k, CURVE_ORDER);
          s = Fn2.create(ik * Fn2.create(m + r * d));
        }
        if (s === _0n5)
          return;
        let recovery = getRecoveryBit(q.x, q.y, r);
        let normS = s;
        if (lowS && isBiggerThanHalfOrder(s)) {
          normS = Fn2.neg(s);
          recovery ^= 1;
        }
        return new Signature(r, normS, hasLargeRecoveryLifts ? void 0 : recovery);
      }
      return { seed, k2sig };
    }
    function sign(message, secretKey, opts2 = {}) {
      const { seed, k2sig } = prepSig(message, secretKey, opts2);
      const drbg = createHmacDrbg(hash_.outputLen, Fn2.BYTES, hmac2);
      const sig = drbg(seed, k2sig);
      return sig.toBytes(opts2.format);
    }
    function verify(signature, message, publicKey, opts2 = {}) {
      const { lowS, prehash, format } = validateSigOpts(opts2, defaultSigOpts);
      publicKey = abytes2(publicKey, void 0, "publicKey");
      message = validateMsgAndHash(message, prehash);
      if (!isBytes2(signature)) {
        const end = signature instanceof Signature ? ", use sig.toBytes()" : "";
        throw new Error("verify expects Uint8Array signature" + end);
      }
      validateSigLength(signature, format);
      try {
        const sig = Signature.fromBytes(signature, format);
        const P = Point3.fromBytes(publicKey);
        if (P.is0())
          return false;
        if (lowS && sig.hasHighS())
          return false;
        const { r, s } = sig;
        const h = bits2int_modN(message);
        const is = Fn2.inv(s);
        const u1 = Fn2.create(h * is);
        const u2 = Fn2.create(r * is);
        const R = Point3.BASE.mulAddUnsafe(u1, P, u2);
        if (R.is0())
          return false;
        const q = R.toAffine();
        const v = Fn2.create(q.x);
        if (v !== r)
          return false;
        if (format === "recovered" && sig.recovery !== getRecoveryBit(q.x, q.y, r))
          return false;
        return true;
      } catch (e) {
        return false;
      }
    }
    function recoverPublicKey(signature, message, opts2 = {}) {
      const { prehash } = validateSigOpts(opts2, defaultSigOpts);
      message = validateMsgAndHash(message, prehash);
      return Signature.fromBytes(signature, "recovered").recoverPublicKey(message).toBytes();
    }
    return Object.freeze({
      keygen,
      getPublicKey,
      getSharedSecret,
      utils: utils2,
      lengths,
      Point: Point3,
      sign,
      verify,
      recoverPublicKey,
      Signature,
      hash: hash_
    });
  }

  // node_modules/@noble/curves/secp256k1.js
  var secp256k1_CURVE = {
    p: BigInt("0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2f"),
    n: BigInt("0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141"),
    h: BigInt(1),
    a: BigInt(0),
    b: BigInt(7),
    Gx: BigInt("0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798"),
    Gy: BigInt("0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8")
  };
  var secp256k1_ENDO = {
    beta: BigInt("0x7ae96a2b657c07106e64479eac3434e99cf0497512f58995c1396c28719501ee"),
    basises: [
      [BigInt("0x3086d221a7d46bcde86c90e49284eb15"), -BigInt("0xe4437ed6010e88286f547fa90abfe4c3")],
      [BigInt("0x114ca50f7a8e2f3f657c1108d9d44cfd8"), BigInt("0x3086d221a7d46bcde86c90e49284eb15")]
    ]
  };
  var _0n6 = /* @__PURE__ */ BigInt(0);
  var _2n3 = /* @__PURE__ */ BigInt(2);
  function sqrtMod(y) {
    const P = secp256k1_CURVE.p;
    const _3n3 = BigInt(3), _6n = BigInt(6), _11n = BigInt(11), _22n = BigInt(22);
    const _23n = BigInt(23), _44n = BigInt(44), _88n = BigInt(88);
    const b2 = y * y * y % P;
    const b3 = b2 * b2 * y % P;
    const b6 = pow2(b3, _3n3, P) * b3 % P;
    const b9 = pow2(b6, _3n3, P) * b3 % P;
    const b11 = pow2(b9, _2n3, P) * b2 % P;
    const b22 = pow2(b11, _11n, P) * b11 % P;
    const b44 = pow2(b22, _22n, P) * b22 % P;
    const b88 = pow2(b44, _44n, P) * b44 % P;
    const b176 = pow2(b88, _88n, P) * b88 % P;
    const b220 = pow2(b176, _44n, P) * b44 % P;
    const b223 = pow2(b220, _3n3, P) * b3 % P;
    const t1 = pow2(b223, _23n, P) * b22 % P;
    const t2 = pow2(t1, _6n, P) * b2 % P;
    const root = pow2(t2, _2n3, P);
    if (!Fpk1.eql(Fpk1.sqr(root), y))
      throw new Error("Cannot find square root");
    return root;
  }
  var Fpk1 = /* @__PURE__ */ Field(secp256k1_CURVE.p, { sqrt: sqrtMod });
  var Pointk1 = /* @__PURE__ */ weierstrass(secp256k1_CURVE, {
    Fp: Fpk1,
    endo: secp256k1_ENDO
  });
  var secp256k1 = /* @__PURE__ */ ecdsa(Pointk1, sha256);
  var TAGGED_HASH_PREFIXES = /* @__PURE__ */ Object.create(null);
  function taggedHash(tag, ...messages) {
    let tagP = TAGGED_HASH_PREFIXES[tag];
    if (tagP === void 0) {
      const tagH = sha256(asciiToBytes(tag));
      tagP = concatBytes2(tagH, tagH);
      TAGGED_HASH_PREFIXES[tag] = tagP;
    }
    return sha256(concatBytes2(tagP, ...messages));
  }
  var pointToBytes = (point) => point.toBytes(true).slice(1);
  var affineXToBytes = ({ x }) => Fpk1.toBytes(x);
  var hasEven = (y) => !Fpk1.isOdd(y);
  function schnorrGetExtPubKey(priv) {
    const { Fn: Fn2, BASE } = Pointk1;
    const d_ = Fn2.fromBytes(abytes2(priv, 32, "secretKey"));
    const p = BASE.multiply(d_);
    const affine = p.toAffine();
    const scalar = hasEven(affine.y) ? d_ : Fn2.neg(d_);
    return { scalar, bytes: affineXToBytes(affine) };
  }
  function lift_x(x) {
    const Fp = Fpk1;
    if (!Fp.isValidNot0(x))
      throw new Error("invalid x: Fail if x \u2265 p");
    const xx = Fp.sqr(x);
    const c = Fp.add(Fp.mulN(xx, x), BigInt(7));
    let y = Fp.sqrt(c);
    if (!hasEven(y))
      y = Fp.neg(y);
    const p = Pointk1.fromAffine({ x, y });
    p.assertValidity();
    return p;
  }
  var num = bytesToNumberBE;
  function challenge(...args) {
    return Pointk1.Fn.create(num(taggedHash("BIP0340/challenge", ...args)));
  }
  function schnorrGetPublicKey(secretKey) {
    return schnorrGetExtPubKey(secretKey).bytes;
  }
  function schnorrSign(message, secretKey, auxRand = randomBytes(32)) {
    const { Fn: Fn2, BASE } = Pointk1;
    const m = copyBytes(abytes2(message, void 0, "message"));
    const { bytes: px, scalar: d } = schnorrGetExtPubKey(secretKey);
    const a = abytes2(auxRand, 32, "auxRand");
    const t = Fn2.toBytes(d ^ num(taggedHash("BIP0340/aux", a)));
    const rand = taggedHash("BIP0340/nonce", t, px, m);
    const k_ = Fn2.create(num(rand));
    if (k_ === _0n6)
      throw new Error("sign failed: k is zero");
    const p = BASE.multiply(k_);
    const affine = p.toAffine();
    const k = hasEven(affine.y) ? k_ : Fn2.neg(k_);
    const rx = affineXToBytes(affine);
    const e = challenge(rx, px, m);
    const sig = new Uint8Array(64);
    sig.set(rx, 0);
    sig.set(Fn2.toBytes(Fn2.create(k + e * d)), 32);
    if (!schnorrVerify(sig, m, px))
      throw new Error("sign: Invalid signature produced");
    return sig;
  }
  function schnorrVerify(signature, message, publicKey) {
    const { Fp, Fn: Fn2, BASE } = Pointk1;
    const sig = abytes2(signature, 64, "signature");
    const m = abytes2(message, void 0, "message");
    const pub = abytes2(publicKey, 32, "publicKey");
    try {
      const P = lift_x(num(pub));
      const rBytes = sig.subarray(0, 32);
      const r = num(rBytes);
      if (!Fp.isValidNot0(r))
        return false;
      const s = num(sig.subarray(32, 64));
      if (!Fn2.isValidNot0(s))
        return false;
      const e = challenge(rBytes, pointToBytes(P), m);
      const R = BASE.mulAddUnsafe(s, P, Fn2.neg(e));
      const { x, y } = R.toAffine();
      if (R.is0() || !hasEven(y) || !Fp.eql(x, r))
        return false;
      return true;
    } catch (error) {
      return false;
    }
  }
  var schnorr = /* @__PURE__ */ (() => {
    const size = 32;
    const seedLength = 48;
    const randomSecretKey = (seed) => {
      seed = seed === void 0 ? randomBytes(seedLength) : seed;
      return mapHashToField(abytes2(seed, seedLength, "seed"), secp256k1_CURVE.n);
    };
    return Object.freeze({
      keygen: createKeygen(randomSecretKey, schnorrGetPublicKey),
      getPublicKey: schnorrGetPublicKey,
      sign: schnorrSign,
      verify: schnorrVerify,
      Point: Pointk1,
      utils: Object.freeze({
        randomSecretKey,
        taggedHash,
        lift_x,
        pointToBytes
      }),
      lengths: Object.freeze({
        secretKey: size,
        publicKey: size,
        publicKeyHasPrefix: false,
        signature: size * 2,
        seed: seedLength
      })
    });
  })();

  // node_modules/@noble/hashes/legacy.js
  var Rho160 = /* @__PURE__ */ Uint8Array.from([
    7,
    4,
    13,
    1,
    10,
    6,
    15,
    3,
    12,
    0,
    9,
    5,
    2,
    14,
    11,
    8
  ]);
  var Id160 = /* @__PURE__ */ (() => Uint8Array.from(new Array(16).fill(0).map((_, i) => i)))();
  var Pi160 = /* @__PURE__ */ (() => Id160.map((i) => (9 * i + 5) % 16))();
  var idxLR = /* @__PURE__ */ (() => {
    const L = [Id160];
    const R = [Pi160];
    const res = [L, R];
    for (let i = 0; i < 4; i++)
      for (let j of res)
        j.push(j[i].map((k) => Rho160[k]));
    return res;
  })();
  var idxL = /* @__PURE__ */ (() => idxLR[0])();
  var idxR = /* @__PURE__ */ (() => idxLR[1])();
  var shifts160 = /* @__PURE__ */ [
    [11, 14, 15, 12, 5, 8, 7, 9, 11, 13, 14, 15, 6, 7, 9, 8],
    [12, 13, 11, 15, 6, 9, 9, 7, 12, 15, 11, 13, 7, 8, 7, 7],
    [13, 15, 14, 11, 7, 7, 6, 8, 13, 14, 13, 12, 5, 5, 6, 9],
    [14, 11, 12, 14, 8, 6, 5, 5, 15, 12, 15, 14, 9, 9, 8, 6],
    [15, 12, 13, 13, 9, 5, 8, 6, 14, 11, 12, 11, 8, 6, 5, 5]
  ].map((i) => Uint8Array.from(i));
  var shiftsL160 = /* @__PURE__ */ idxL.map((idx, i) => idx.map((j) => shifts160[i][j]));
  var shiftsR160 = /* @__PURE__ */ idxR.map((idx, i) => idx.map((j) => shifts160[i][j]));
  var Kl160 = /* @__PURE__ */ Uint32Array.from([
    0,
    1518500249,
    1859775393,
    2400959708,
    2840853838
  ]);
  var Kr160 = /* @__PURE__ */ Uint32Array.from([
    1352829926,
    1548603684,
    1836072691,
    2053994217,
    0
  ]);
  function ripemd_f(group, x, y, z) {
    if (group === 0)
      return x ^ y ^ z;
    if (group === 1)
      return x & y | ~x & z;
    if (group === 2)
      return (x | ~y) ^ z;
    if (group === 3)
      return x & z | y & ~z;
    return x ^ (y | ~z);
  }
  var BUF_160 = /* @__PURE__ */ new Uint32Array(16);
  var _RIPEMD160 = class extends HashMD {
    constructor() {
      super(64, 20, 8, true);
      __publicField(this, "h0", 1732584193 | 0);
      __publicField(this, "h1", 4023233417 | 0);
      __publicField(this, "h2", 2562383102 | 0);
      __publicField(this, "h3", 271733878 | 0);
      __publicField(this, "h4", 3285377520 | 0);
    }
    get() {
      const { h0, h1, h2, h3, h4 } = this;
      return [h0, h1, h2, h3, h4];
    }
    set(h0, h1, h2, h3, h4) {
      this.h0 = h0 | 0;
      this.h1 = h1 | 0;
      this.h2 = h2 | 0;
      this.h3 = h3 | 0;
      this.h4 = h4 | 0;
    }
    _cloneInto(to) {
      (to || (to = new this.constructor())).set(...this.get());
      return this._cloneIntoMeta(to);
    }
    process(view2, offset) {
      for (let i = 0; i < 16; i++, offset += 4)
        BUF_160[i] = view2.getUint32(offset, true);
      let al = this.h0 | 0, ar = al, bl = this.h1 | 0, br = bl, cl = this.h2 | 0, cr = cl, dl = this.h3 | 0, dr = dl, el = this.h4 | 0, er = el;
      for (let group = 0; group < 5; group++) {
        const rGroup = 4 - group;
        const hbl = Kl160[group], hbr = Kr160[group];
        const rl = idxL[group], rr = idxR[group];
        const sl = shiftsL160[group], sr = shiftsR160[group];
        for (let i = 0; i < 16; i++) {
          const tl = rotl(al + ripemd_f(group, bl, cl, dl) + BUF_160[rl[i]] + hbl, sl[i]) + el | 0;
          al = el, el = dl, dl = rotl(cl, 10) | 0, cl = bl, bl = tl;
        }
        for (let i = 0; i < 16; i++) {
          const tr = rotl(ar + ripemd_f(rGroup, br, cr, dr) + BUF_160[rr[i]] + hbr, sr[i]) + er | 0;
          ar = er, er = dr, dr = rotl(cr, 10) | 0, cr = br, br = tr;
        }
      }
      this.set(this.h1 + cl + dr | 0, this.h2 + dl + er | 0, this.h3 + el + ar | 0, this.h4 + al + br | 0, this.h0 + bl + cr | 0);
    }
    roundClean() {
      clean(BUF_160);
    }
    destroy() {
      this.destroyed = true;
      clean(this.buffer);
      this.set(0, 0, 0, 0, 0);
    }
  };
  var ripemd160 = /* @__PURE__ */ createHasher(() => new _RIPEMD160());

  // node_modules/@scure/base/index.js
  var freeze = (fn) => Object.freeze(fn());
  function isBytes3(a) {
    return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in a && a.BYTES_PER_ELEMENT === 1;
  }
  function abytes3(b) {
    if (!isBytes3(b))
      throw new TypeError("Uint8Array expected");
  }
  function isArrayOf(isString, arr) {
    if (!Array.isArray(arr))
      return false;
    if (arr.length === 0)
      return true;
    if (isString) {
      return arr.every((item) => typeof item === "string");
    } else {
      return arr.every((item) => Number.isSafeInteger(item));
    }
  }
  function afn(input) {
    if (typeof input !== "function")
      throw new TypeError("function expected");
    return true;
  }
  function astr(label, input) {
    if (typeof input !== "string")
      throw new TypeError(`${label}: string expected`);
    return true;
  }
  function anumber3(n, title = "number") {
    if (typeof n !== "number")
      throw new TypeError(`${title}: expected number, got ${typeof n}`);
    if (!Number.isSafeInteger(n))
      throw new RangeError(`${title}: expected safe integer, got ${n}`);
  }
  function anumArr(label, input) {
    if (!isArrayOf(false, input))
      throw new TypeError(`${label}: array of numbers expected`);
  }
  function chain(...args) {
    const id = (a) => a;
    const wrap2 = (a, b) => (c) => a(b(c));
    const encode = args.map((x) => x.encode).reduceRight(wrap2, id);
    const decode = args.map((x) => x.decode).reduce(wrap2, id);
    return { encode, decode };
  }
  function normalize(fn) {
    afn(fn);
    return { encode: (from) => from, decode: (to) => fn(to) };
  }
  var powers = /* @__PURE__ */ (() => {
    let res = [];
    for (let i = 0; i < 40; i++)
      res.push(2 ** i);
    return res;
  })();
  function u8ToNumArr(u8, len = u8.length) {
    const res = new Array(len);
    for (let i = 0; i < len; i++)
      res[i] = u8[i];
    return res;
  }
  var asciiDecoder = /* @__PURE__ */ (() => {
    try {
      const decoder = new TextDecoder();
      return decoder.decode(Uint8Array.of(65, 48, 43, 127)) === "A0+\x7F" ? decoder : void 0;
    } catch (e) {
      return void 0;
    }
  })();
  var B2S_CHUNK = 8192;
  function charcodesToString(codes) {
    const len = codes.length;
    if (asciiDecoder !== void 0 && len >= 12)
      return asciiDecoder.decode(codes);
    if (len <= B2S_CHUNK)
      return String.fromCharCode.apply(null, codes);
    let res = "";
    for (let i = 0; i < len; i += B2S_CHUNK)
      res += String.fromCharCode.apply(null, codes.subarray(i, i + B2S_CHUNK));
    return res;
  }
  function radix2(bits) {
    anumber3(bits);
    if (bits <= 0 || bits > 8)
      throw new RangeError("radix2: bits should be in (0..8]");
    const mask = powers[bits] - 1;
    return {
      encode: (bytes) => {
        abytes3(bytes);
        const len = bytes.length;
        const res = new Uint8Array(Math.ceil(len * 8 / bits));
        let carry = 0;
        let pos = 0;
        let j = 0;
        for (let i = 0; i < len; ) {
          if (i + 2 < len) {
            carry = carry << 24 | bytes[i] << 16 | bytes[i + 1] << 8 | bytes[i + 2];
            pos += 24;
            i += 3;
          } else {
            carry = (carry << 8 | bytes[i]) & 65535;
            pos += 8;
            i++;
          }
          for (; ; ) {
            pos -= bits;
            res[j++] = carry >> pos & mask;
            if (pos < bits)
              break;
          }
        }
        if (pos > 0)
          res[j] = carry << bits - pos & mask;
        return res;
      },
      decode: (digits) => {
        const len = digits.length;
        const res = new Uint8Array(Math.floor(len * bits / 8));
        let carry = 0;
        let pos = 0;
        let j = 0;
        for (let i = 0; i < len; i++) {
          carry = (carry << bits | digits[i]) & 65535;
          pos += bits;
          for (; pos >= 8; pos -= 8)
            res[j++] = carry >> pos - 8 & 255;
        }
        carry = carry << 8 - pos & 255;
        if (pos >= bits)
          throw new Error("Excess padding");
        if (carry > 0)
          throw new Error(`Non-zero padding: ${carry}`);
        return res;
      }
    };
  }
  function alphabet(letters, aliases) {
    const len = letters.length;
    if (len > 128)
      throw new Error("alphabet: max 128 letters");
    const encTable = new Uint8Array(len);
    const decTable = new Int8Array(128).fill(-1);
    for (let i = 0; i < len; i++) {
      const code = letters.charCodeAt(i);
      if (letters.codePointAt(i) !== code || code > 127)
        throw new Error("alphabet: single-char ASCII letters only");
      encTable[i] = code;
      decTable[code] = i;
    }
    if (aliases !== void 0) {
      for (const alias of Object.keys(aliases)) {
        const code = alias.charCodeAt(0);
        const target = decTable[aliases[alias].charCodeAt(0)];
        if (alias.length !== 1 || code > 127 || target === void 0 || target === -1)
          throw new Error(`alphabet: invalid alias ${alias}`);
        decTable[code] = target;
      }
    }
    return {
      encode: (digits) => {
        const codes = new Uint8Array(digits.length);
        for (let i = 0; i < digits.length; i++) {
          const d = digits[i];
          const code = encTable[d];
          if (code === void 0)
            throw new Error(`alphabet.encode: invalid digit ${d}`);
          codes[i] = code;
        }
        return charcodesToString(codes);
      },
      decode: (input) => {
        astr("decode", input);
        const slen = input.length;
        const digits = new Uint8Array(slen);
        for (let i = 0; i < slen; i++) {
          const code = input.charCodeAt(i);
          const digit = code < 128 ? decTable[code] : -1;
          if (digit === -1)
            throw new Error(`Unknown letter "${input[i]}". Allowed: ${letters}`);
          digits[i] = digit;
        }
        return digits;
      }
    };
  }
  function unsafeWrapper(fn) {
    afn(fn);
    return function(...args) {
      try {
        return fn.apply(null, args);
      } catch (e) {
      }
    };
  }
  function checksum(len, fn) {
    anumber3(len);
    if (len <= 0)
      throw new RangeError(`checksum length must be positive: ${len}`);
    afn(fn);
    const _fn = fn;
    return {
      encode(data) {
        abytes3(data);
        const sum = _fn(data).slice(0, len);
        const res = new Uint8Array(data.length + len);
        res.set(data);
        res.set(sum, data.length);
        return res;
      },
      decode(data) {
        abytes3(data);
        const payload = data.slice(0, -len);
        const oldChecksum = data.slice(-len);
        const newChecksum = _fn(payload).slice(0, len);
        for (let i = 0; i < len; i++)
          if (newChecksum[i] !== oldChecksum[i])
            throw new Error("Invalid checksum");
        return payload;
      }
    };
  }
  var B58_GROUP = 656356768;
  var RADIX_BASE_N_MAX_LENGTH = 65536;
  var BASE_N_MAX_BYTES = 2048;
  var BASE_N_MAX_CHARS = 4096;
  var radixBaseN = (BASE, GROUP) => ({
    encode: (bytes) => {
      abytes3(bytes);
      const blen = bytes.length;
      if (blen === 0)
        return new Uint8Array(0);
      if (blen >= RADIX_BASE_N_MAX_LENGTH)
        throw new Error("invalid length");
      let zeros = 0;
      while (zeros < blen - 1 && bytes[zeros] === 0)
        zeros++;
      const nlimbs = Math.ceil(blen / 2);
      const limbs = new Uint16Array(nlimbs);
      const odd = blen & 1;
      if (odd)
        limbs[0] = bytes[0];
      for (let i = odd, j2 = odd; i < blen; i += 2, j2++)
        limbs[j2] = bytes[i] << 8 | bytes[i + 1];
      const groups = [];
      let pos = 0;
      while (pos < nlimbs) {
        let carry = 0;
        for (let i = pos; i < nlimbs; i++) {
          const cur = carry * 65536 + limbs[i];
          const q = Math.floor(cur / GROUP);
          carry = cur - q * GROUP;
          limbs[i] = q;
          if (q === 0 && i === pos)
            pos++;
        }
        groups.push(carry);
      }
      const top = groups.length - 1;
      let sig = top * 5;
      for (let v = groups[top]; ; v = Math.floor(v / BASE)) {
        sig++;
        if (v < BASE)
          break;
      }
      const res = new Uint8Array(zeros + sig);
      let j = res.length - 1;
      for (let g = 0; g < top; g++) {
        let v = groups[g];
        for (let k = 0; k < 5; k++) {
          res[j--] = v % BASE;
          v = Math.floor(v / BASE);
        }
      }
      for (let v = groups[top]; j >= zeros; v = Math.floor(v / BASE))
        res[j--] = v % BASE;
      return res;
    },
    decode: (digits) => {
      abytes3(digits);
      const dlen = digits.length;
      if (dlen === 0)
        return new Uint8Array(0);
      if (dlen >= RADIX_BASE_N_MAX_LENGTH)
        throw new Error("invalid length");
      let zeros = 0;
      while (zeros < dlen - 1 && digits[zeros] === 0)
        zeros++;
      const limbs = new Uint16Array(Math.ceil(dlen * 6 / 16) + 1);
      let used = 0;
      let i = 0;
      let group = dlen % 5 || 5;
      while (i < dlen) {
        let gval = 0;
        let factor = 1;
        for (const end = i + group; i < end; i++) {
          const d = digits[i];
          if (d >= BASE)
            throw new Error(`invalid integer: ${d}`);
          gval = gval * BASE + d;
          factor *= BASE;
        }
        group = 5;
        let carry = gval;
        for (let k = 0; k < used; k++) {
          const cur = limbs[k] * factor + carry;
          carry = Math.floor(cur / 65536);
          limbs[k] = cur - carry * 65536;
        }
        for (; carry > 0; carry = Math.floor(carry / 65536))
          limbs[used++] = carry % 65536;
      }
      const valueBytes = used === 0 ? 1 : used * 2 - (limbs[used - 1] < 256 ? 1 : 0);
      const res = new Uint8Array(zeros + valueBytes);
      let j = res.length - 1;
      for (let k = 0; k < used; k++) {
        const limb = limbs[k];
        res[j--] = limb & 255;
        if (j >= zeros)
          res[j--] = limb >> 8;
      }
      return res;
    }
  });
  var genBaseN = (radix, abc) => {
    const letters = alphabet(abc);
    return {
      encode(bytes) {
        abytes3(bytes);
        if (bytes.length > BASE_N_MAX_BYTES)
          throw new Error("invalid length");
        return letters.encode(radix.encode(bytes));
      },
      decode(str) {
        astr("baseN.decode", str);
        if (str.length > BASE_N_MAX_CHARS)
          throw new Error("invalid length");
        return radix.decode(letters.decode(str));
      }
    };
  };
  var radix58 = /* @__PURE__ */ radixBaseN(58, B58_GROUP);
  var genBase58 = (abc) => genBaseN(radix58, abc);
  var base58 = /* @__PURE__ */ freeze(() => genBase58("123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"));
  var createBase58check = (sha2563) => {
    afn(sha2563);
    const _sha256 = sha2563;
    return chain(checksum(4, (data) => _sha256(_sha256(data))), base58);
  };
  var BECH_ALPHABET = /* @__PURE__ */ alphabet("qpzry9x8gf2tvdw0s3jn54khce6mua7l");
  var BECH_UPPERCASE_PRINTABLE = /^[\x21-\x60\x7b-\x7e]+$/;
  function assertBech32Printable(label, value) {
    for (let i = 0; i < value.length; i++) {
      const c = value.charCodeAt(i);
      if (c < 33 || c > 126)
        throw new Error(`${label}: printable ASCII expected`);
    }
  }
  function wordsToU8(words) {
    const len = words.length;
    const res = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      const w = words[i];
      if (w < 0 || w >= 32)
        throw new Error(`alphabet.encode: invalid digit ${w}`);
      res[i] = w;
    }
    return res;
  }
  var POLYMOD_GENERATORS = [996825010, 642813549, 513874426, 1027748829, 705979059];
  function bech32Polymod(pre) {
    const b = pre >> 25;
    let chk = (pre & 33554431) << 5;
    for (let i = 0; i < POLYMOD_GENERATORS.length; i++) {
      if ((b >> i & 1) === 1)
        chk ^= POLYMOD_GENERATORS[i];
    }
    return chk;
  }
  function bechChecksum(prefix, words, encodingConst = 1) {
    const len = prefix.length;
    let chk = 1;
    for (let i = 0; i < len; i++) {
      const c = prefix.charCodeAt(i);
      if (c < 33 || c > 126)
        throw new Error(`Invalid prefix (${prefix})`);
      chk = bech32Polymod(chk) ^ c >> 5;
    }
    chk = bech32Polymod(chk);
    for (let i = 0; i < len; i++)
      chk = bech32Polymod(chk) ^ prefix.charCodeAt(i) & 31;
    for (let v of words)
      chk = bech32Polymod(chk) ^ v;
    for (let i = 0; i < 6; i++)
      chk = bech32Polymod(chk);
    chk ^= encodingConst;
    const sum = new Uint8Array(6);
    for (let i = 0; i < 6; i++)
      sum[i] = chk >>> 5 * (5 - i) & 31;
    return BECH_ALPHABET.encode(sum);
  }
  function genBech32(encoding) {
    const ENCODING_CONST = encoding === "bech32" ? 1 : 734539939;
    const _words = radix2(5);
    const toWords = (from) => {
      abytes3(from);
      const len = from.length;
      const res = new Array(Math.ceil(len * 8 / 5));
      let carry = 0;
      let pos = 0;
      let j = 0;
      for (let i = 0; i < len; i++) {
        carry = carry << 8 | from[i];
        pos += 8;
        for (; pos >= 5; pos -= 5)
          res[j++] = carry >> pos - 5 & 31;
      }
      if (pos > 0)
        res[j] = carry << 5 - pos & 31;
      return res;
    };
    const fromWords = (to) => {
      anumArr("radix2.decode", to);
      const len = to.length;
      const digits = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        const w = to[i];
        if (w < 0 || w >= 32)
          throw new Error(`convertRadix2: invalid word=${w}`);
        digits[i] = w;
      }
      return _words.decode(digits);
    };
    const fromWordsUnsafe = unsafeWrapper(fromWords);
    function encode(prefix, words, limit = 90) {
      astr("bech32.encode prefix", prefix);
      if (limit !== false)
        anumber3(limit, "limit");
      if (isBytes3(words))
        words = u8ToNumArr(words);
      anumArr("bech32.encode", words);
      const plen = prefix.length;
      if (plen === 0)
        throw new TypeError(`Invalid prefix length ${plen}`);
      const actualLength = plen + 7 + words.length;
      if (limit !== false && actualLength > limit)
        throw new TypeError(`Length ${actualLength} exceeds limit ${limit}`);
      assertBech32Printable("bech32.encode prefix", prefix);
      const lowered = prefix.toLowerCase();
      const sum = bechChecksum(lowered, words, ENCODING_CONST);
      return `${lowered}1${BECH_ALPHABET.encode(wordsToU8(words))}${sum}`;
    }
    function decode(str, limit = 90) {
      astr("bech32.decode input", str);
      if (limit !== false)
        anumber3(limit, "limit");
      const slen = str.length;
      if (slen < 8 || limit !== false && slen > limit)
        throw new TypeError(`invalid string length ${slen}, expected (8..${limit})`);
      const lowered = str.toLowerCase();
      if (str !== lowered) {
        if (!BECH_UPPERCASE_PRINTABLE.test(str)) {
          assertBech32Printable("bech32.decode input", str);
          throw new Error(`mixed-case string not allowed`);
        }
      }
      const sepIndex = lowered.lastIndexOf("1");
      if (sepIndex === 0 || sepIndex === -1)
        throw new Error(`invalid separator "1"`);
      const prefix = lowered.slice(0, sepIndex);
      const data = lowered.slice(sepIndex + 1);
      if (data.length < 6)
        throw new Error("invalid data length");
      const digits = BECH_ALPHABET.decode(data);
      const words = u8ToNumArr(digits, digits.length - 6);
      const sum = bechChecksum(prefix, words, ENCODING_CONST);
      if (!data.endsWith(sum))
        throw new Error(`Invalid checksum in ${str}`);
      return { prefix, words };
    }
    const decodeUnsafe = unsafeWrapper(decode);
    function decodeToBytes(str, limit = 90) {
      const { prefix, words } = decode(str, limit);
      return {
        prefix,
        words,
        bytes: fromWords(words)
      };
    }
    function encodeFromBytes(prefix, bytes) {
      return encode(prefix, toWords(bytes));
    }
    return {
      encode,
      decode,
      encodeFromBytes,
      decodeToBytes,
      decodeUnsafe,
      fromWords,
      fromWordsUnsafe,
      toWords
    };
  }
  var bech32 = /* @__PURE__ */ freeze(() => genBech32("bech32"));
  var bech32m = /* @__PURE__ */ freeze(() => genBech32("bech32m"));
  var hexFallback = /* @__PURE__ */ freeze(() => chain(
    radix2(4),
    // Case-insensitive decode via table aliases instead of a toLowerCase pass.
    alphabet("0123456789abcdef", { A: "a", B: "b", C: "c", D: "d", E: "e", F: "f" }),
    normalize((s) => {
      astr("hex", s);
      if (s.length % 2 !== 0)
        throw new TypeError(`hex.decode: odd-length string (${s.length})`);
      return s;
    })
  ));
  var hasHexBuiltin2 = /* @__PURE__ */ (() => (
    // Require both directions before enabling the native hex path so encode/decode stay symmetric.
    typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function"
  ))();
  var hexBuiltin = {
    // Keep local type guards so the native path preserves library-level input errors.
    // Native toHex emits lowercase hex, matching the fallback alphabet and Node's hex strings.
    encode(data) {
      abytes3(data);
      return data.toHex();
    },
    // Native fromHex accepts either hex case and rejects odd-length / non-hex syntax.
    decode(s) {
      astr("hex", s);
      return Uint8Array.fromHex(s);
    }
  };
  var hex = /* @__PURE__ */ freeze(() => hasHexBuiltin2 ? hexBuiltin : hexFallback);

  // node_modules/@scure/bip32/index.js
  var Point = /* @__PURE__ */ (() => secp256k1.Point)();
  var Fn = /* @__PURE__ */ (() => Point.Fn)();
  var base58check = /* @__PURE__ */ createBase58check(sha256);
  var MASTER_SECRET = /* @__PURE__ */ (() => {
    return Uint8Array.from("Bitcoin seed".split(""), (char) => char.charCodeAt(0));
  })();
  var BITCOIN_VERSIONS = { private: 76066276, public: 76067358 };
  var HARDENED_OFFSET = 2147483648;
  var MAX_DEPTH = 255;
  var hash160 = (data) => ripemd160(sha256(data));
  var fromU32 = (data) => createView(data).getUint32(0, false);
  var toU32 = (n, title = "number") => {
    if (typeof n !== "number")
      throw new TypeError(`"${title}" expected number, got type=${typeof n}`);
    if (!Number.isSafeInteger(n) || n < 0 || n > 2 ** 32 - 1)
      throw new RangeError(`"${title}" expected integer in range 0..2**32-1, got ${n}`);
    const buf = new Uint8Array(4);
    createView(buf).setUint32(0, n, false);
    return buf;
  };
  var validateVersions = (versions, title = "versions") => {
    if (!(typeof versions === "object" && versions !== null))
      throw new Error("versions must be an object");
    toU32(versions.private, `${title}.private`);
    toU32(versions.public, `${title}.public`);
    return versions;
  };
  var HDKey = class _HDKey {
    constructor(opt) {
      __publicField(this, "versions");
      __publicField(this, "depth", 0);
      __publicField(this, "index", 0);
      __publicField(this, "parentFingerprint", 0);
      __publicField(this, "_chainCode", null);
      __publicField(this, "_privateKey");
      __publicField(this, "_publicKey");
      __publicField(this, "_pubHash");
      if (!opt || typeof opt !== "object") {
        throw new Error("HDKey.constructor must not be called directly");
      }
      const depth = opt.depth ?? 0;
      const index = opt.index ?? 0;
      const parentFingerprint = opt.parentFingerprint ?? 0;
      if (!Number.isSafeInteger(depth) || depth < 0 || depth > MAX_DEPTH) {
        throw new RangeError("HDKey: depth must be an integer in range 0..255");
      }
      toU32(index, "index");
      toU32(parentFingerprint, "parentFingerprint");
      if (depth === 0 && (index !== 0 || parentFingerprint !== 0)) {
        throw new Error("HDKey: zero depth with non-zero index/parent fingerprint");
      }
      this.versions = opt.versions ? validateVersions(opt.versions) : BITCOIN_VERSIONS;
      this.depth = depth;
      if (opt.chainCode)
        abytes(opt.chainCode, 32);
      this._chainCode = opt.chainCode ? Uint8Array.from(opt.chainCode) : null;
      this.index = index;
      this.parentFingerprint = parentFingerprint;
      if (opt.publicKey && opt.privateKey) {
        throw new Error("HDKey: publicKey and privateKey at same time.");
      }
      if (opt.privateKey) {
        if (!secp256k1.utils.isValidSecretKey(opt.privateKey))
          throw new Error("Invalid private key");
        this._privateKey = Uint8Array.from(opt.privateKey);
        this._publicKey = secp256k1.getPublicKey(this._privateKey, true);
      } else if (opt.publicKey) {
        this._publicKey = Point.fromBytes(opt.publicKey).toBytes(true);
      } else {
        throw new Error("HDKey: no public or private key provided");
      }
      this._pubHash = hash160(this._publicKey);
    }
    get fingerprint() {
      if (!this._pubHash) {
        throw new Error("No publicKey set!");
      }
      return fromU32(this._pubHash);
    }
    get identifier() {
      return this._pubHash ? Uint8Array.from(this._pubHash) : void 0;
    }
    get pubKeyHash() {
      return this._pubHash ? Uint8Array.from(this._pubHash) : void 0;
    }
    get privateKey() {
      return this._privateKey ? Uint8Array.from(this._privateKey) : null;
    }
    get publicKey() {
      return this._publicKey ? Uint8Array.from(this._publicKey) : null;
    }
    get chainCode() {
      return this._chainCode ? Uint8Array.from(this._chainCode) : null;
    }
    get privateExtendedKey() {
      const priv = this._privateKey;
      if (!priv) {
        throw new Error("No private key");
      }
      return base58check.encode(this.serialize(this.versions.private, concatBytes(Uint8Array.of(0), priv)));
    }
    get publicExtendedKey() {
      if (!this._publicKey) {
        throw new Error("No public key");
      }
      return base58check.encode(this.serialize(this.versions.public, this._publicKey));
    }
    static fromMasterSeed(seed, versions = BITCOIN_VERSIONS) {
      abytes(seed);
      versions = validateVersions(versions);
      if (8 * seed.length < 128 || 8 * seed.length > 512) {
        throw new RangeError("HDKey: seed length must be between 128 and 512 bits; 256 bits is advised, got " + seed.length);
      }
      const I = hmac(sha512, MASTER_SECRET, seed);
      const privateKey = I.slice(0, 32);
      const chainCode = I.slice(32);
      return new _HDKey({ versions, chainCode, privateKey });
    }
    static fromExtendedKey(base58key, versions = BITCOIN_VERSIONS) {
      versions = validateVersions(versions);
      const keyBuffer = base58check.decode(base58key);
      if (keyBuffer.length !== 78) {
        throw new Error(`HDKey: invalid extended key length: expected 78 bytes, got ${keyBuffer.length}`);
      }
      const keyView = createView(keyBuffer);
      const version = keyView.getUint32(0, false);
      const opt = {
        versions,
        depth: keyBuffer[4],
        parentFingerprint: keyView.getUint32(5, false),
        index: keyView.getUint32(9, false),
        chainCode: keyBuffer.slice(13, 45)
      };
      const key = keyBuffer.slice(45);
      const isPriv = key[0] === 0;
      if (version !== versions[isPriv ? "private" : "public"]) {
        throw new Error("Version mismatch");
      }
      if (isPriv) {
        return new _HDKey({ ...opt, privateKey: key.slice(1) });
      } else {
        return new _HDKey({ ...opt, publicKey: key });
      }
    }
    static fromJSON(json) {
      return _HDKey.fromExtendedKey("xpriv" in json ? json.xpriv : json.xpub);
    }
    derive(path) {
      if (!/^[mM]'?/.test(path)) {
        throw new Error('Path must start with "m" or "M"');
      }
      if (/^[mM]'?$/.test(path)) {
        return this;
      }
      const parts = path.replace(/^[mM]'?\//, "").split("/");
      if (parts.length > MAX_DEPTH - this.depth) {
        throw new Error("HDKey: path exceeds the serializable depth 255");
      }
      let child = this;
      for (const c of parts) {
        const m = /^(\d+)('?)$/.exec(c);
        const m1 = m && m[1];
        if (!m || m.length !== 3 || typeof m1 !== "string")
          throw new Error("invalid child index: " + c);
        let idx = +m1;
        if (!Number.isSafeInteger(idx) || idx >= HARDENED_OFFSET) {
          throw new Error("Invalid index");
        }
        if (m[2] === "'") {
          idx += HARDENED_OFFSET;
        }
        child = child.deriveChild(idx);
      }
      return child;
    }
    deriveChild(index) {
      return this._deriveChild(index);
    }
    /** Test-only implementation seam. Production callers must use deriveChild(). */
    _deriveChild(index, _I) {
      if (!this._publicKey || !this._chainCode) {
        throw new Error("No publicKey or chainCode set");
      }
      let data = toU32(index, "index");
      if (index >= HARDENED_OFFSET) {
        const priv = this._privateKey;
        if (!priv) {
          throw new Error("Could not derive hardened child key");
        }
        data = concatBytes(Uint8Array.of(0), priv, data);
      } else {
        data = concatBytes(this._publicKey, data);
      }
      const out = _I || hmac(sha512, this._chainCode, data);
      abytes(out, 64);
      const childTweak = out.slice(0, 32);
      const chainCode = out.slice(32);
      const opt = {
        versions: this.versions,
        chainCode,
        depth: this.depth + 1,
        parentFingerprint: this.fingerprint,
        index
      };
      if (opt.depth > MAX_DEPTH) {
        throw new Error("HDKey: depth exceeds the serializable value 255");
      }
      const retry = () => {
        const maxIndex = this._privateKey ? 2 ** 32 - 1 : HARDENED_OFFSET - 1;
        if (index >= maxIndex) {
          throw new Error(`HDKey: cannot retry child derivation at index ${index}`);
        }
        return this.deriveChild(index + 1);
      };
      const ctweak = Fn.fromBytes(childTweak, true);
      if (!Fn.isValid(ctweak))
        return retry();
      if (this._privateKey) {
        const added = Fn.create(Fn.fromBytes(this._privateKey) + ctweak);
        if (!Fn.isValidNot0(added))
          return retry();
        opt.privateKey = Fn.toBytes(added);
      } else {
        const point = Point.fromBytes(this._publicKey);
        const added = ctweak === 0n ? point : point.add(Point.BASE.multiply(ctweak));
        if (added.equals(Point.ZERO))
          return retry();
        opt.publicKey = added.toBytes(true);
      }
      return new _HDKey(opt);
    }
    sign(hash) {
      if (!this._privateKey) {
        throw new Error("No privateKey set!");
      }
      abytes(hash, 32);
      return secp256k1.sign(hash, this._privateKey, { prehash: false });
    }
    verify(hash, signature) {
      abytes(hash, 32);
      abytes(signature, 64);
      if (!this._publicKey) {
        throw new Error("No publicKey set!");
      }
      return secp256k1.verify(signature, hash, this._publicKey, { prehash: false });
    }
    wipePrivateData() {
      if (this._privateKey) {
        this._privateKey.fill(0);
        this._privateKey = void 0;
      }
      return this;
    }
    // TODO(v3): Make automatic JSON serialization public-only so JSON.stringify cannot expose xpriv.
    toJSON() {
      return this.toPrivateJSON();
    }
    /**
     * Explicitly exports private key material. Treat the returned value as a secret.
     */
    toPrivateJSON() {
      return {
        xpriv: this.privateExtendedKey,
        xpub: this.publicExtendedKey
      };
    }
    serialize(version, key) {
      if (!this._chainCode) {
        throw new Error("No chainCode set");
      }
      abytes(key, 33);
      return concatBytes(toU32(version, "version"), new Uint8Array([this.depth]), toU32(this.parentFingerprint, "parentFingerprint"), toU32(this.index, "index"), this._chainCode, key);
    }
  };

  // node_modules/@noble/hashes/sha3.js
  var _0n7 = BigInt(0);
  var _1n5 = BigInt(1);
  var _2n4 = BigInt(2);
  var _7n2 = BigInt(7);
  var _256n = BigInt(256);
  var _0x71n = BigInt(113);
  var SHA3_PI = [];
  var SHA3_ROTL = [];
  var _SHA3_IOTA = [];
  for (let round = 0, R = _1n5, x = 1, y = 0; round < 24; round++) {
    [x, y] = [y, (2 * x + 3 * y) % 5];
    SHA3_PI.push(2 * (5 * y + x));
    SHA3_ROTL.push((round + 1) * (round + 2) / 2 % 64);
    let t = _0n7;
    for (let j = 0; j < 7; j++) {
      R = (R << _1n5 ^ (R >> _7n2) * _0x71n) % _256n;
      if (R & _2n4)
        t ^= _1n5 << (_1n5 << BigInt(j)) - _1n5;
    }
    _SHA3_IOTA.push(t);
  }
  var IOTAS = split(_SHA3_IOTA, true);
  var SHA3_IOTA_H = IOTAS[0];
  var SHA3_IOTA_L = IOTAS[1];
  var rotlSH = (h, l, s) => h << s | l >>> 32 - s;
  var rotlSL = (h, l, s) => l << s | h >>> 32 - s;
  var rotlBH = (h, l, s) => l << s - 32 | h >>> 64 - s;
  var rotlBL = (h, l, s) => h << s - 32 | l >>> 64 - s;
  var rotlH = (h, l, s) => s > 32 ? rotlBH(h, l, s) : rotlSH(h, l, s);
  var rotlL = (h, l, s) => s > 32 ? rotlBL(h, l, s) : rotlSL(h, l, s);
  var B = new Uint32Array(5 * 2);
  function keccakP(s, rounds = 24) {
    if (!(s instanceof Uint32Array))
      throw new TypeError('"s" expected Uint32Array(50), got type=' + typeof s);
    if (s.length !== 50)
      throw new RangeError('"s" expected Uint32Array(50), got length=' + s.length);
    anumber(rounds, "rounds");
    if (rounds < 1 || rounds > 24)
      throw new Error('"rounds" expected integer 1..24');
    for (let round = 24 - rounds; round < 24; round++) {
      for (let x = 0; x < 10; x++)
        B[x] = s[x] ^ s[x + 10] ^ s[x + 20] ^ s[x + 30] ^ s[x + 40];
      for (let x = 0; x < 10; x += 2) {
        const idx1 = (x + 8) % 10;
        const idx0 = (x + 2) % 10;
        const B0 = B[idx0];
        const B1 = B[idx0 + 1];
        const Th = rotlH(B0, B1, 1) ^ B[idx1];
        const Tl = rotlL(B0, B1, 1) ^ B[idx1 + 1];
        for (let y = 0; y < 50; y += 10) {
          s[x + y] ^= Th;
          s[x + y + 1] ^= Tl;
        }
      }
      let curH = s[2];
      let curL = s[3];
      for (let t = 0; t < 24; t++) {
        const shift = SHA3_ROTL[t];
        const Th = rotlH(curH, curL, shift);
        const Tl = rotlL(curH, curL, shift);
        const PI = SHA3_PI[t];
        curH = s[PI];
        curL = s[PI + 1];
        s[PI] = Th;
        s[PI + 1] = Tl;
      }
      for (let y = 0; y < 50; y += 10) {
        const b0 = s[y], b1 = s[y + 1], b2 = s[y + 2], b3 = s[y + 3];
        s[y] ^= ~s[y + 2] & s[y + 4];
        s[y + 1] ^= ~s[y + 3] & s[y + 5];
        s[y + 2] ^= ~s[y + 4] & s[y + 6];
        s[y + 3] ^= ~s[y + 5] & s[y + 7];
        s[y + 4] ^= ~s[y + 6] & s[y + 8];
        s[y + 5] ^= ~s[y + 7] & s[y + 9];
        s[y + 6] ^= ~s[y + 8] & b0;
        s[y + 7] ^= ~s[y + 9] & b1;
        s[y + 8] ^= ~b0 & b2;
        s[y + 9] ^= ~b1 & b3;
      }
      s[0] ^= SHA3_IOTA_H[round];
      s[1] ^= SHA3_IOTA_L[round];
    }
    clean(B);
  }
  var Keccak = class _Keccak {
    // NOTE: we accept arguments in bytes instead of bits here.
    constructor(blockLen, suffix, outputLen, enableXOF = false, rounds = 24) {
      __publicField(this, "state");
      __publicField(this, "pos", 0);
      __publicField(this, "posOut", 0);
      __publicField(this, "finished", false);
      __publicField(this, "state32");
      __publicField(this, "destroyed", false);
      __publicField(this, "blockLen");
      __publicField(this, "suffix");
      __publicField(this, "outputLen");
      __publicField(this, "canXOF");
      __publicField(this, "enableXOF", false);
      __publicField(this, "rounds");
      anumber(blockLen, "blockLen");
      anumber(suffix, "suffix");
      anumber(rounds, "rounds");
      abool(enableXOF, "enableXOF");
      this.blockLen = blockLen;
      this.suffix = suffix;
      this.outputLen = outputLen;
      this.enableXOF = enableXOF;
      this.canXOF = enableXOF;
      this.rounds = rounds;
      anumber(outputLen, "outputLen");
      if (!(0 < blockLen && blockLen < 200))
        throw new Error('"blockLen" must be 1..199');
      this.state = new Uint8Array(200);
      this.state32 = u32(this.state);
    }
    clone() {
      return this._cloneInto();
    }
    keccak() {
      swap32IfBE(this.state32);
      keccakP(this.state32, this.rounds);
      swap32IfBE(this.state32);
      this.posOut = 0;
      this.pos = 0;
    }
    update(data) {
      aexists(this);
      abytes(data);
      const { blockLen, state, state32 } = this;
      const len = data.length;
      const canUseU32 = blockLen % 4 === 0 && data.byteOffset % 4 === 0;
      const blockLen32 = blockLen / 4;
      const data32 = canUseU32 && len >= blockLen ? u32(data) : void 0;
      for (let pos = 0; pos < len; ) {
        if (data32 !== void 0 && this.pos === 0 && pos % 4 === 0 && len - pos >= blockLen) {
          for (let i = 0, o = pos / 4; i < blockLen32; i++)
            state32[i] ^= data32[o + i];
          pos += blockLen;
          this.pos = blockLen;
          this.keccak();
          continue;
        }
        const take = Math.min(blockLen - this.pos, len - pos);
        for (let i = 0; i < take; i++)
          state[this.pos++] ^= data[pos++];
        if (this.pos === blockLen)
          this.keccak();
      }
      return this;
    }
    finish() {
      if (this.finished)
        return;
      this.finished = true;
      const { state, suffix, pos, blockLen } = this;
      state[pos] ^= suffix;
      if ((suffix & 128) !== 0 && pos === blockLen - 1)
        this.keccak();
      state[blockLen - 1] ^= 128;
      this.keccak();
    }
    writeInto(out) {
      aexists(this, false);
      abytes(out);
      this.finish();
      const bufferOut = this.state;
      const { blockLen } = this;
      for (let pos = 0, len = out.length; pos < len; ) {
        if (this.posOut >= blockLen)
          this.keccak();
        const take = Math.min(blockLen - this.posOut, len - pos);
        out.set(bufferOut.subarray(this.posOut, this.posOut + take), pos);
        this.posOut += take;
        pos += take;
      }
      return out;
    }
    xofInto(out) {
      if (!this.enableXOF)
        throw new Error("XOF is not enabled");
      return this.writeInto(out);
    }
    xof(bytes) {
      anumber(bytes);
      return this.xofInto(new Uint8Array(bytes));
    }
    digestInto(out) {
      aoutput(out, this);
      if (this.finished)
        throw new Error("digest() was already called");
      this.writeInto(out.length === this.outputLen ? out : out.subarray(0, this.outputLen));
      this.destroy();
    }
    digest() {
      const out = new Uint8Array(this.outputLen);
      this.digestInto(out);
      return out;
    }
    destroy() {
      this.destroyed = true;
      clean(this.state);
    }
    _cloneInto(to) {
      const { blockLen, suffix, outputLen, rounds, enableXOF } = this;
      to || (to = new _Keccak(blockLen, suffix, outputLen, enableXOF, rounds));
      to.blockLen = blockLen;
      to.state32.set(this.state32);
      to.pos = this.pos;
      to.posOut = this.posOut;
      to.finished = this.finished;
      to.rounds = rounds;
      to.suffix = suffix;
      to.outputLen = outputLen;
      to.enableXOF = enableXOF;
      to.canXOF = this.canXOF;
      to.destroyed = this.destroyed;
      return to;
    }
  };
  var genKeccak = (suffix, blockLen, outputLen, info = {}) => createHasher(() => new Keccak(blockLen, suffix, outputLen), info);
  var keccak_256 = /* @__PURE__ */ genKeccak(1, 136, 32);

  // node_modules/micro-packed/index.js
  var restrictedKeys = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype"]);
  var validateFieldName = (name, label) => {
    if (typeof name !== "string")
      throw new Error(`${label} should be string, got ${typeof name}`);
    if (name.includes(".."))
      throw new TypeError(`${label} ${name} cannot contain path parent ..`);
    if (name.includes("/"))
      throw new TypeError(`${label} ${name} cannot contain path separator /`);
    if (restrictedKeys.has(name))
      throw new Error(`${label} ${name} is reserved`);
  };
  function equalBytes(a, b) {
    if (a.length !== b.length)
      return false;
    for (let i = 0; i < a.length; i++)
      if (a[i] !== b[i])
        return false;
    return true;
  }
  function createFindBytes(needle) {
    if (needle.length === 1) {
      const byte = needle[0];
      return (data, pos = 0) => {
        const idx = data.indexOf(byte, pos);
        return idx === -1 ? void 0 : idx;
      };
    }
    const back = new Uint32Array(needle.length);
    for (let i = 1, j = 0; i < needle.length; i++) {
      while (j && needle[i] !== needle[j])
        j = back[j - 1];
      if (needle[i] === needle[j])
        back[i] = ++j;
    }
    return (data, pos = 0) => {
      for (let i = pos, j = 0; i < data.length; i++) {
        while (j && data[i] !== needle[j])
          j = back[j - 1];
        if (data[i] !== needle[j])
          continue;
        if (++j === needle.length)
          return i - needle.length + 1;
      }
      return void 0;
    };
  }
  var findBytes = (needle, data, pos = 0) => createFindBytes(needle)(data, pos);
  function isBytes4(a) {
    return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in a && a.BYTES_PER_ELEMENT === 1;
  }
  function concatBytes3(...arrays) {
    let sum = 0;
    for (let i = 0; i < arrays.length; i++) {
      const a = arrays[i];
      if (!isBytes4(a))
        throw new Error("Uint8Array expected");
      sum += a.length;
    }
    const res = new Uint8Array(sum);
    for (let i = 0, pad = 0; i < arrays.length; i++) {
      const a = arrays[i];
      res.set(a, pad);
      pad += a.length;
    }
    return res;
  }
  var createView2 = (arr) => new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
  var _0n8 = /* @__PURE__ */ BigInt(0);
  var _1n6 = /* @__PURE__ */ BigInt(1);
  var _2n5 = /* @__PURE__ */ BigInt(2);
  var _10n = /* @__PURE__ */ BigInt(10);
  function isPlainObject(obj) {
    return Object.prototype.toString.call(obj) === "[object Object]";
  }
  function isNum(num2) {
    return Number.isSafeInteger(num2);
  }
  var hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  var utils = /* @__PURE__ */ Object.freeze({
    equalBytes,
    isBytes: isBytes4,
    isCoder,
    checkBounds,
    concatBytes: concatBytes3,
    createView: createView2,
    isPlainObject
  });
  var Bitset = /* @__PURE__ */ Object.freeze({
    BITS: 32,
    FULL_MASK: -1 >>> 0,
    // 1<<32 will overflow
    len: (len) => {
      if (!isNum(len) || len < 0)
        throw new Error(`wrong len=${len}`);
      return Math.ceil(len / 32);
    },
    create: (len) => new Uint32Array(Bitset.len(len)),
    clean: (bs) => bs.fill(0),
    debug: (bs) => Array.from(bs).map((i) => (i >>> 0).toString(2).padStart(32, "0")),
    checkLen: (bs, len) => {
      if (Bitset.len(len) === bs.length)
        return;
      throw new Error(`wrong length=${bs.length}. Expected: ${Bitset.len(len)}`);
    },
    chunkLen: (bsLen, pos, len) => {
      if (!isNum(bsLen) || bsLen < 0)
        throw new Error(`wrong bsLen=${bsLen}`);
      if (!isNum(pos) || pos < 0)
        throw new Error(`wrong pos=${pos}`);
      if (!isNum(len) || len < 0)
        throw new Error(`wrong len=${len}`);
      if (pos > bsLen - len)
        throw new Error(`wrong range=${pos}/${len} of ${bsLen}`);
    },
    set: (bs, chunk, value, allowRewrite = true) => {
      if (!isNum(chunk) || chunk < 0 || chunk >= bs.length)
        return false;
      if (!allowRewrite && (bs[chunk] & value) !== 0)
        return false;
      bs[chunk] |= value;
      return true;
    },
    pos: (pos, i) => ({
      chunk: Math.floor((pos + i) / 32),
      mask: 1 << 32 - (pos + i) % 32 - 1
    }),
    indices: (bs, len, invert2 = false) => {
      Bitset.checkLen(bs, len);
      const { FULL_MASK, BITS } = Bitset;
      const left = BITS - len % BITS;
      const lastMask = left ? FULL_MASK >>> left << left : FULL_MASK;
      const res = [];
      for (let i = 0; i < bs.length; i++) {
        let c = bs[i];
        if (invert2)
          c = ~c;
        if (i === bs.length - 1)
          c &= lastMask;
        if (c === 0)
          continue;
        for (let j = 0; j < BITS; j++) {
          const m = 1 << BITS - j - 1;
          if (c & m)
            res.push(i * BITS + j);
        }
      }
      return res;
    },
    range: (arr) => {
      const res = [];
      let cur;
      for (const i of arr) {
        if (cur === void 0 || i !== cur.pos + cur.length)
          res.push(cur = { pos: i, length: 1 });
        else
          cur.length += 1;
      }
      return res;
    },
    rangeDebug: (bs, len, invert2 = false) => `[${Bitset.range(Bitset.indices(bs, len, invert2)).map((i) => `(${i.pos}/${i.length})`).join(", ")}]`,
    setRange: (bs, bsLen, pos, len, allowRewrite = true) => {
      Bitset.chunkLen(bsLen, pos, len);
      if (len === 0)
        return true;
      const { FULL_MASK, BITS } = Bitset;
      const first = pos % BITS ? Math.floor(pos / BITS) : void 0;
      const lastPos = pos + len;
      const last = lastPos % BITS ? Math.floor(lastPos / BITS) : void 0;
      const canSet = (chunk, value) => chunk >= 0 && chunk < bs.length && (bs[chunk] & value) === 0;
      if (!allowRewrite) {
        if (first !== void 0 && first === last) {
          if (!canSet(first, FULL_MASK >>> BITS - len << BITS - len - pos))
            return false;
        } else {
          if (first !== void 0 && !canSet(first, FULL_MASK >>> pos % BITS))
            return false;
          const start2 = first !== void 0 ? first + 1 : pos / BITS;
          const end2 = last !== void 0 ? last : lastPos / BITS;
          for (let i = start2; i < end2; i++)
            if (!canSet(i, FULL_MASK))
              return false;
          if (last !== void 0 && first !== last) {
            if (!canSet(last, FULL_MASK << BITS - lastPos % BITS))
              return false;
          }
        }
      }
      if (first !== void 0 && first === last)
        return Bitset.set(bs, first, FULL_MASK >>> BITS - len << BITS - len - pos, allowRewrite);
      if (first !== void 0) {
        if (!Bitset.set(bs, first, FULL_MASK >>> pos % BITS, allowRewrite))
          return false;
      }
      const start = first !== void 0 ? first + 1 : pos / BITS;
      const end = last !== void 0 ? last : lastPos / BITS;
      for (let i = start; i < end; i++)
        if (!Bitset.set(bs, i, FULL_MASK, allowRewrite))
          return false;
      if (last !== void 0 && first !== last) {
        if (!Bitset.set(bs, last, FULL_MASK << BITS - lastPos % BITS, allowRewrite))
          return false;
      }
      return true;
    }
  });
  var Path = /* @__PURE__ */ Object.freeze({
    /**
     * Internal method for handling stack of paths (debug, errors, dynamic fields via path)
     * `.pop()` always happens after the wrapped function.
     * Fields inside the object are tracked via Reader/Writer enterField()/exitField(),
     * which the debugger overrides to observe per-field byte ranges.
     * NOTE: we don't want to do '.pop' on error!
     */
    pushObj: (stack, obj, objFn) => {
      stack.push({ obj });
      objFn();
      stack.pop();
    },
    path: (stack) => {
      const res = [];
      for (const i of stack)
        if (i.field !== void 0)
          res.push(i.field === "" ? '""' : `${i.field}`);
      return res.join("/");
    },
    err: (name, stack, msg) => {
      const text = `${name}(${Path.path(stack)}): ${typeof msg === "string" ? msg : msg.message}`;
      const err = msg instanceof TypeError ? new TypeError(text) : msg instanceof RangeError ? new RangeError(text) : new Error(text);
      if (msg instanceof Error && msg.stack) {
        const from = `${msg.name}: ${msg.message}`;
        const to = `${err.name}: ${err.message}`;
        err.stack = msg.stack.startsWith(from) ? `${to}${msg.stack.slice(from.length)}` : msg.stack;
      }
      return err;
    },
    resolve: (stack, path) => {
      const parts = path.split("/");
      const objPath = stack.map((i2) => i2.obj);
      let i = 0;
      for (; i < parts.length; i++) {
        if (parts[i] === "..")
          objPath.pop();
        else
          break;
      }
      let cur = objPath.pop();
      for (; i < parts.length; i++) {
        if (!cur || cur[parts[i]] === void 0)
          return void 0;
        cur = cur[parts[i]];
      }
      return cur;
    }
  });
  var _Reader = class __Reader {
    constructor(data, opts = {}, stack = [], parent = void 0, parentOffset = 0) {
      __publicField(this, "pos", 0);
      __publicField(this, "data");
      __publicField(this, "opts");
      __publicField(this, "stack");
      __publicField(this, "parent");
      __publicField(this, "parentOffset");
      __publicField(this, "bitBuf", 0);
      __publicField(this, "bitPos", 0);
      __publicField(this, "bs");
      // bitset
      __publicField(this, "view");
      if (!isBytes4(data))
        throw new TypeError(`Reader: expected Uint8Array, got ${typeof data}`);
      if (!isPlainObject(opts))
        throw new TypeError(`ReaderOpts: expected plain object, got ${opts}`);
      if (opts.allowUnreadBytes !== void 0 && typeof opts.allowUnreadBytes !== "boolean")
        throw new TypeError(`ReaderOpts.allowUnreadBytes: expected boolean, got ${typeof opts.allowUnreadBytes}`);
      if (opts.allowMultipleReads !== void 0 && typeof opts.allowMultipleReads !== "boolean")
        throw new TypeError(`ReaderOpts.allowMultipleReads: expected boolean, got ${typeof opts.allowMultipleReads}`);
      this.data = data;
      this.opts = opts;
      this.stack = stack;
      this.parent = parent;
      this.parentOffset = parentOffset;
      this.view = createView2(data);
    }
    /** Internal method for pointers. */
    _enablePointers() {
      if (this.parent)
        return this.parent._enablePointers();
      if (this.bs)
        return;
      this.bs = Bitset.create(this.data.length);
      Bitset.setRange(this.bs, this.data.length, 0, this.pos, this.opts.allowMultipleReads);
    }
    markBytesBS(pos, len) {
      if (this.parent)
        return this.parent.markBytesBS(this.parentOffset + pos, len);
      if (!len)
        return true;
      if (!this.bs)
        return true;
      return Bitset.setRange(this.bs, this.data.length, pos, len, false);
    }
    markBytes(len) {
      const pos = this.pos;
      const res = this.markBytesBS(pos, len);
      if (!this.opts.allowMultipleReads && !res)
        throw this.err(`multiple read pos=${pos} len=${len}`);
      this.pos += len;
      return res;
    }
    pushObj(obj, objFn) {
      return Path.pushObj(this.stack, obj, objFn);
    }
    enterField(field) {
      const last = this.stack[this.stack.length - 1];
      if (last === void 0 || last.field !== void 0)
        throw this.err(`enterField: invalid stack state, field=${field}`);
      last.field = field;
    }
    // Intentionally not called on throw, so Path.err() can report the failing leaf.
    exitField() {
      this.stack[this.stack.length - 1].field = void 0;
    }
    readView(n, fn) {
      if (!isNum(n) || n < 0)
        throw this.err(`readView: wrong length=${n}`);
      if (this.pos + n > this.data.length)
        throw this.err("readView: Unexpected end of buffer");
      const res = fn(this.view, this.pos);
      this.markBytes(n);
      return res;
    }
    // read bytes by absolute offset
    absBytes(n) {
      if (!isNum(n) || n < 0 || n > this.data.length)
        throw new Error("Unexpected end of buffer");
      return this.data.subarray(n);
    }
    finish() {
      if (this.opts.allowUnreadBytes)
        return;
      if (this.bitPos) {
        throw this.err(`${this.bitPos} bits left after unpack: ${hex.encode(this.data.subarray(this.pos))}`);
      }
      if (this.bs && !this.parent) {
        const notRead = Bitset.indices(this.bs, this.data.length, true);
        if (notRead.length) {
          const formatted = Bitset.range(notRead).map(({ pos, length }) => `(${pos}/${length})[${hex.encode(this.data.subarray(pos, pos + length))}]`).join(", ");
          throw this.err(`unread byte ranges: ${formatted} (total=${this.data.length})`);
        } else
          return;
      }
      if (!this.isEnd()) {
        throw this.err(`${this.leftBytes} bytes ${this.bitPos} bits left after unpack: ${hex.encode(this.data.subarray(this.pos))}`);
      }
    }
    // User methods
    err(msg) {
      return Path.err("Reader", this.stack, msg);
    }
    offsetReader(n) {
      if (!isNum(n) || n < 0 || n > this.data.length)
        throw this.err("offsetReader: Unexpected end of buffer");
      return new __Reader(this.absBytes(n), this.opts, this.stack, this, n);
    }
    bytes(n, peek = false) {
      if (this.bitPos)
        throw this.err("readBytes: bitPos not empty");
      if (!isNum(n) || n < 0)
        throw this.err(`readBytes: wrong length=${n}`);
      if (this.pos + n > this.data.length)
        throw this.err("readBytes: Unexpected end of buffer");
      const slice = this.data.subarray(this.pos, this.pos + n);
      if (!peek)
        this.markBytes(n);
      return slice;
    }
    byte(peek = false) {
      if (this.bitPos)
        throw this.err("readByte: bitPos not empty");
      if (this.pos + 1 > this.data.length)
        throw this.err("readByte: Unexpected end of buffer");
      const data = this.data[this.pos];
      if (!peek)
        this.markBytes(1);
      return data;
    }
    get leftBytes() {
      return this.data.length - this.pos;
    }
    get totalBytes() {
      return this.data.length;
    }
    isEnd() {
      return this.pos >= this.data.length && !this.bitPos;
    }
    progress() {
      return this.pos * 8 - this.bitPos;
    }
    // bits are read in BE mode (left to right): (0b1000_0000).readBits(1) == 1
    bits(bits) {
      if (!isNum(bits) || bits < 0)
        throw this.err(`BitReader: wrong length=${bits}`);
      if (bits > 32)
        throw this.err("BitReader: cannot read more than 32 bits in single call");
      let out = 0;
      while (bits) {
        if (!this.bitPos) {
          this.bitBuf = this.byte();
          this.bitPos = 8;
        }
        const take = Math.min(bits, this.bitPos);
        this.bitPos -= take;
        out = out << take | this.bitBuf >> this.bitPos & 2 ** take - 1;
        this.bitBuf &= 2 ** this.bitPos - 1;
        bits -= take;
      }
      return out >>> 0;
    }
    find(needle, pos = this.pos) {
      if (!isBytes4(needle))
        throw this.err(`find: needle is not bytes! ${needle}`);
      if (this.bitPos)
        throw this.err("find: bitPos not empty");
      if (!needle.length)
        throw this.err(`find: needle is empty`);
      if (!isNum(pos) || pos < 0)
        throw this.err(`find: wrong pos=${pos}`);
      return findBytes(needle, this.data, pos);
    }
  };
  var _Writer = class {
    constructor(stack = []) {
      __publicField(this, "pos", 0);
      __publicField(this, "stack");
      // Small writes are carved out of writer-owned chunks; caller-provided bytes() buffers are kept
      // by reference between them. A single realloc'd buffer was measured slower for tiny encodes
      // (basic/encode bench: 395ns -> 560ns), copy-on-grow is what chunking avoids.
      __publicField(this, "buffers", []);
      // Every chunk ever allocated by this writer, so finish(clean) can zeroize them whole.
      __publicField(this, "chunks", []);
      __publicField(this, "chunk");
      __publicField(this, "chunkView");
      // lazy: only writeView() needs it
      __publicField(this, "chunkPos", 0);
      __publicField(this, "run");
      __publicField(this, "nextChunkSize", 0);
      // 0 = size the first chunk to the first write
      __publicField(this, "ptrs", []);
      __publicField(this, "bitBuf", 0);
      __publicField(this, "bitPos", 0);
      __publicField(this, "finished", false);
      this.stack = stack;
    }
    // Reserves `len` contiguous writer-owned bytes and returns their offset inside `this.chunk`.
    carve(len) {
      if (this.chunk === void 0 || this.chunk.length - this.chunkPos < len) {
        const size = Math.max(len, this.nextChunkSize, 64);
        this.nextChunkSize = Math.min(size * 8, 4096);
        this.chunk = new Uint8Array(size);
        this.chunkView = void 0;
        this.chunkPos = 0;
        this.run = void 0;
        this.chunks.push(this.chunk);
      }
      const pos = this.chunkPos;
      if (this.run === void 0) {
        this.run = { chunk: this.chunk, start: pos, end: pos + len };
        this.buffers.push(this.run);
      } else
        this.run.end += len;
      this.chunkPos = pos + len;
      this.pos += len;
      return pos;
    }
    pushObj(obj, objFn) {
      return Path.pushObj(this.stack, obj, objFn);
    }
    enterField(field) {
      const last = this.stack[this.stack.length - 1];
      if (last === void 0 || last.field !== void 0)
        throw this.err(`enterField: invalid stack state, field=${field}`);
      last.field = field;
    }
    // Intentionally not called on throw, so Path.err() can report the failing leaf.
    exitField() {
      this.stack[this.stack.length - 1].field = void 0;
    }
    writeView(len, fn) {
      if (this.finished)
        throw this.err("buffer: finished");
      if (!isNum(len) || len < 0 || len > 8)
        throw new Error(`wrong writeView length=${len}`);
      if (this.bitPos)
        throw this.err("writeBytes: ends with non-empty bit buffer");
      const pos = this.carve(len);
      if (this.chunkView === void 0)
        this.chunkView = createView2(this.chunk);
      fn(this.chunkView, pos);
    }
    // User methods
    err(msg) {
      return Path.err("Writer", this.stack, msg);
    }
    bytes(b) {
      if (this.finished)
        throw this.err("buffer: finished");
      if (this.bitPos)
        throw this.err("writeBytes: ends with non-empty bit buffer");
      if (!isBytes4(b))
        throw this.err(`writeBytes: expected Uint8Array, got ${typeof b}`);
      this.buffers.push(b);
      this.run = void 0;
      this.pos += b.length;
    }
    byte(b) {
      if (this.finished)
        throw this.err("buffer: finished");
      if (this.bitPos)
        throw this.err("writeByte: ends with non-empty bit buffer");
      if (!isNum(b) || b < 0 || b > 255)
        throw this.err(`writeByte: wrong value=${b}`);
      const pos = this.carve(1);
      this.chunk[pos] = b;
    }
    finish(clean2 = true) {
      if (this.finished)
        throw this.err("buffer: finished");
      if (this.bitPos)
        throw this.err("buffer: ends with non-empty bit buffer");
      const buffers = this.buffers;
      let sum = 0;
      for (let i = 0; i < buffers.length; i++) {
        const b = buffers[i];
        sum += isBytes4(b) ? b.length : b.end - b.start;
      }
      for (let i = 0; i < this.ptrs.length; i++)
        sum += this.ptrs[i].buffer.length;
      const buf = new Uint8Array(sum);
      let pad = 0;
      for (let i = 0; i < buffers.length; i++) {
        const b = buffers[i];
        if (isBytes4(b)) {
          buf.set(b, pad);
          pad += b.length;
        } else {
          buf.set(b.chunk.subarray(b.start, b.end), pad);
          pad += b.end - b.start;
        }
      }
      for (let i = 0; i < this.ptrs.length; i++) {
        buf.set(this.ptrs[i].buffer, pad);
        pad += this.ptrs[i].buffer.length;
      }
      for (let pos = this.pos, i = 0; i < this.ptrs.length; i++) {
        const ptr = this.ptrs[i];
        buf.set(ptr.ptr.encode(pos), ptr.pos);
        pos += ptr.buffer.length;
      }
      if (clean2) {
        for (const c of this.chunks)
          c.fill(0);
        this.chunks = [];
        this.chunk = void 0;
        this.chunkView = void 0;
        this.chunkPos = 0;
        this.run = void 0;
        this.buffers = [];
        for (const p of this.ptrs)
          p.buffer.fill(0);
        this.ptrs = [];
        this.finished = true;
        this.bitBuf = 0;
      }
      return buf;
    }
    bits(value, bits) {
      if (this.finished)
        throw this.err("buffer: finished");
      if (!isNum(bits) || bits < 0)
        throw this.err(`writeBits: wrong length=${bits}`);
      if (bits > 32)
        throw this.err("writeBits: cannot write more than 32 bits in single call");
      if (!isNum(value) || value < 0)
        throw this.err(`writeBits: wrong value=${value}`);
      if (value >= 2 ** bits)
        throw this.err(`writeBits: value (${value}) >= 2**bits (${bits})`);
      while (bits) {
        const take = Math.min(bits, 8 - this.bitPos);
        this.bitBuf = this.bitBuf << take | value >> bits - take;
        this.bitPos += take;
        bits -= take;
        value &= 2 ** bits - 1;
        if (this.bitPos === 8) {
          this.bitPos = 0;
          const pos = this.carve(1);
          this.chunk[pos] = this.bitBuf;
        }
      }
    }
  };
  function checkBounds(value, bits, signed) {
    if (signed) {
      if (bits <= _0n8)
        throw new Error(`checkBounds: signed bits must be positive, got ${bits}`);
      const signBit = _2n5 ** (bits - _1n6);
      if (value < -signBit || value >= signBit)
        throw new Error(`value out of signed bounds. Expected ${-signBit} <= ${value} < ${signBit}`);
    } else {
      const max = _2n5 ** bits;
      if (_0n8 > value || value >= max)
        throw new Error(`value out of unsigned bounds. Expected 0 <= ${value} < ${max}`);
    }
  }
  function _wrap(inner) {
    const _inner = inner;
    return {
      // NOTE: we cannot export validate here, since it is likely mistake.
      // Raw inner throws propagate unchanged; path-aware errors must use w.err/r.err or validate().
      encodeStream: _inner.encodeStream,
      decodeStream: _inner.decodeStream,
      size: _inner.size,
      encode: (value) => {
        const w = new _Writer();
        _inner.encodeStream(w, value);
        return w.finish();
      },
      decode: (data, opts = {}) => {
        if (!isBytes4(data))
          throw new TypeError(`decode: expected Uint8Array, got ${typeof data}`);
        const r = new _Reader(data, opts);
        const res = _inner.decodeStream(r);
        r.finish();
        return res;
      }
    };
  }
  function validate(inner, fn) {
    if (!isCoder(inner))
      throw new TypeError(`validate: invalid inner value ${inner}`);
    if (typeof fn !== "function")
      throw new TypeError("validate: fn should be function");
    return _wrap({
      size: inner.size,
      encodeStream: (w, value) => {
        let res;
        try {
          res = fn(value);
        } catch (e) {
          throw w.err(e);
        }
        inner.encodeStream(w, res);
      },
      decodeStream: (r) => {
        const res = inner.decodeStream(r);
        try {
          return fn(res);
        } catch (e) {
          throw r.err(e);
        }
      }
    });
  }
  var wrap = (inner) => {
    const _inner = inner;
    if (!isPlainObject(_inner))
      throw new TypeError(`wrap: invalid inner value ${_inner}`);
    if (typeof _inner.encodeStream !== "function")
      throw new TypeError("wrap: encodeStream should be function");
    if (typeof _inner.decodeStream !== "function")
      throw new TypeError("wrap: decodeStream should be function");
    if (_inner.size !== void 0 && (!isNum(_inner.size) || _inner.size < 0))
      throw new TypeError(`wrap: invalid size ${_inner.size}`);
    if (_inner.validate !== void 0 && typeof _inner.validate !== "function")
      throw new TypeError("wrap: validate should be function");
    const res = _wrap(_inner);
    return _inner.validate !== void 0 ? validate(res, _inner.validate) : res;
  };
  var isBaseCoder = (elm) => isPlainObject(elm) && typeof elm.decode === "function" && typeof elm.encode === "function";
  function isCoder(elm) {
    return isPlainObject(elm) && isBaseCoder(elm) && typeof elm.encodeStream === "function" && typeof elm.decodeStream === "function" && (elm.size === void 0 || isNum(elm.size) && elm.size >= 0);
  }
  function dict() {
    return {
      encode: (from) => {
        if (!Array.isArray(from))
          throw new Error("array expected");
        const to = {};
        const seen = /* @__PURE__ */ new Set();
        for (const item of from) {
          if (!Array.isArray(item) || item.length !== 2)
            throw new Error(`array of two elements expected`);
          const name = item[0];
          const value = item[1];
          validateFieldName(name, "dict: key");
          if (seen.has(name))
            throw new Error(`key(${name}) appears twice in struct`);
          seen.add(name);
          to[name] = value;
        }
        return to;
      },
      decode: (to) => {
        if (!isPlainObject(to))
          throw new Error(`expected plain object, got ${to}`);
        for (const name in to)
          validateFieldName(name, "dict: key");
        return Object.entries(to);
      }
    };
  }
  var numberBigint = /* @__PURE__ */ Object.freeze({
    encode: (from) => {
      if (typeof from !== "bigint")
        throw new Error(`expected bigint, got ${typeof from}`);
      if (from > BigInt(Number.MAX_SAFE_INTEGER))
        throw new Error(`element bigger than MAX_SAFE_INTEGER=${from}`);
      if (from < BigInt(Number.MIN_SAFE_INTEGER))
        throw new Error(`element smaller than MIN_SAFE_INTEGER=${from}`);
      return Number(from);
    },
    decode: (to) => {
      if (!isNum(to))
        throw new Error("element is not a safe integer");
      return BigInt(to);
    }
  });
  function tsEnum(e) {
    if (!isPlainObject(e))
      throw new Error("plain object expected");
    return {
      encode: (from) => {
        if (!isNum(from) || !(from in e))
          throw new Error(`wrong value ${from}`);
        return e[from];
      },
      decode: (to) => {
        if (typeof to !== "string")
          throw new Error(`wrong value ${typeof to}`);
        const value = e[to];
        if (!hasOwn(e, to) || !isNum(value))
          throw new Error(`wrong value ${to}`);
        return value;
      }
    };
  }
  function decimal(precision, round = false) {
    if (!isNum(precision) || precision < 0)
      throw new Error(`decimal/precision: wrong value ${precision}`);
    if (typeof round !== "boolean")
      throw new Error(`decimal/round: expected boolean, got ${typeof round}`);
    const decimalMask = _10n ** BigInt(precision);
    return {
      encode: (from) => {
        if (typeof from !== "bigint")
          throw new Error(`expected bigint, got ${typeof from}`);
        let s = (from < _0n8 ? -from : from).toString(10);
        let sep = s.length - precision;
        if (sep < 0) {
          s = s.padStart(s.length - sep, "0");
          sep = 0;
        }
        let i = s.length - 1;
        for (; i >= sep && s[i] === "0"; i--)
          ;
        let int = s.slice(0, sep);
        let frac = s.slice(sep, i + 1);
        if (!int)
          int = "0";
        if (from < _0n8)
          int = "-" + int;
        if (!frac)
          return int;
        return `${int}.${frac}`;
      },
      decode: (to) => {
        if (typeof to !== "string")
          throw new Error(`expected string, got ${typeof to}`);
        let neg = false;
        if (to.startsWith("-")) {
          neg = true;
          to = to.slice(1);
        }
        if (!/^(0|[1-9]\d*)(\.\d+)?$/.test(to))
          throw new Error(`wrong string value=${to}`);
        let sep = to.indexOf(".");
        sep = sep === -1 ? to.length : sep;
        const intS = to.slice(0, sep);
        const fracS = to.slice(sep + 1).replace(/0+$/, "");
        const int = BigInt(intS) * decimalMask;
        if (!round && fracS.length > precision) {
          throw new Error(`fractional part cannot be represented with this precision (num=${to}, prec=${precision})`);
        }
        const fracLen = Math.min(fracS.length, precision);
        const frac = BigInt(fracS.slice(0, fracLen)) * _10n ** BigInt(precision - fracLen);
        const value = int + frac;
        if (neg && value === _0n8)
          throw new Error(`negative zero is not allowed`);
        return neg ? -value : value;
      }
    };
  }
  function match(lst) {
    if (!Array.isArray(lst))
      throw new Error(`expected array, got ${typeof lst}`);
    for (const i of lst)
      if (!isBaseCoder(i))
        throw new Error(`wrong base coder ${i}`);
    return {
      encode: (from) => {
        for (const c of lst) {
          let elm;
          try {
            elm = c.encode(from);
          } catch {
            continue;
          }
          if (elm !== void 0)
            return elm;
        }
        throw new Error(`match/encode: cannot find match in ${from}`);
      },
      decode: (to) => {
        for (const c of lst) {
          let elm;
          try {
            elm = c.decode(to);
          } catch {
            continue;
          }
          if (elm !== void 0)
            return elm;
        }
        throw new Error(`match/decode: cannot find match in ${to}`);
      }
    };
  }
  var reverse = (coder) => {
    if (!isBaseCoder(coder))
      throw new Error("BaseCoder expected");
    return { encode: (to) => coder.decode(to), decode: (from) => coder.encode(from) };
  };
  var coders = /* @__PURE__ */ Object.freeze({ dict, numberBigint, tsEnum, decimal, match, reverse });
  var view = (len, opts) => wrap({
    size: len,
    encodeStream: (w, value) => w.writeView(len, (view2, pos) => opts.write(view2, pos, value)),
    decodeStream: (r) => r.readView(len, opts.read),
    validate: (value) => {
      if (typeof value !== "number")
        throw new TypeError(`viewCoder: expected number, got ${typeof value}`);
      if (opts.validate)
        opts.validate(value);
      return value;
    }
  });
  var intView = (len, signed, opts) => {
    const bits = len * 8;
    const signBit = 2 ** (bits - 1);
    const validateSigned = (value) => {
      if (!isNum(value))
        throw new TypeError(`sintView: value is not safe integer: ${value}`);
      if (value < -signBit || value >= signBit) {
        throw new RangeError(`sintView: value out of bounds. Expected ${-signBit} <= ${value} < ${signBit}`);
      }
    };
    const maxVal = 2 ** bits;
    const validateUnsigned = (value) => {
      if (!isNum(value))
        throw new TypeError(`uintView: value is not safe integer: ${value}`);
      if (0 > value || value >= maxVal) {
        throw new RangeError(`uintView: value out of bounds. Expected 0 <= ${value} < ${maxVal}`);
      }
    };
    return view(len, {
      write: opts.write,
      read: opts.read,
      validate: signed ? validateSigned : validateUnsigned
    });
  };
  var U32LE = /* @__PURE__ */ Object.freeze(
    /* @__PURE__ */ intView(4, false, {
      read: (view2, pos) => view2.getUint32(pos, true),
      write: (view2, pos, value) => view2.setUint32(pos, value, true)
    })
  );
  var U16LE = /* @__PURE__ */ Object.freeze(
    /* @__PURE__ */ intView(2, false, {
      read: (view2, pos) => view2.getUint16(pos, true),
      write: (view2, pos, value) => view2.setUint16(pos, value, true)
    })
  );
  var U8 = /* @__PURE__ */ Object.freeze(
    /* @__PURE__ */ intView(1, false, {
      read: (view2, pos) => view2.getUint8(pos),
      write: (view2, pos, value) => view2.setUint8(pos, value)
    })
  );
  function apply(inner, base) {
    if (!isCoder(inner))
      throw new TypeError(`apply: invalid inner value ${inner}`);
    if (!isBaseCoder(base))
      throw new TypeError(`apply: invalid base value ${base}`);
    return wrap({
      size: inner.size,
      encodeStream: (w, value) => {
        let innerValue;
        try {
          innerValue = base.decode(value);
        } catch (e) {
          throw w.err("" + e);
        }
        return inner.encodeStream(w, innerValue);
      },
      decodeStream: (r) => {
        const innerValue = inner.decodeStream(r);
        try {
          return base.encode(innerValue);
        } catch (e) {
          throw r.err("" + e);
        }
      }
    });
  }

  // node_modules/@scure/btc-signer/utils.js
  function aarray2(item, title, inner = () => {
  }) {
    if (!Array.isArray(item))
      throw new TypeError(`"${title}" expected array, got type=${typeof item}`);
    for (let i = 0; i < item.length; i++)
      inner(item[i], `${title}[${i}]`);
    return item;
  }
  function astring2(value, title = "") {
    if (typeof value !== "string") {
      const prefix = title && `"${title}" `;
      throw new TypeError(prefix + "expected string, got type=" + typeof value);
    }
    return value;
  }
  function validateObject2(object, fields = {}, optFields = {}, _title = "object") {
    return validateObject(object, fields, optFields);
  }
  var Point2 = /* @__PURE__ */ (() => secp256k1.Point)();
  var isBytes5 = /* @__PURE__ */ (() => utils.isBytes)();
  var concatBytes4 = /* @__PURE__ */ (() => utils.concatBytes)();
  var equalBytes2 = /* @__PURE__ */ (() => utils.equalBytes)();
  var sha2562 = /* @__PURE__ */ (() => sha256)();
  var hash1602 = (msg) => ripemd160(sha2562(msg));
  var PubT = /* @__PURE__ */ (() => Object.freeze({
    ecdsa: 0,
    schnorr: 1
  }))();
  function validatePubkey(pub, type) {
    const len = pub.length;
    if (type === PubT.ecdsa) {
      if (len === 32)
        throw new RangeError("Expected non-Schnorr key");
      Point2.fromBytes(pub);
      return pub;
    } else if (type === PubT.schnorr) {
      if (len !== 32)
        throw new RangeError("Expected 32-byte Schnorr key");
      schnorr.utils.lift_x(bytesToNumberBE(pub));
      return pub;
    } else {
      throw new TypeError("Unknown key type");
    }
  }
  var NETWORK = /* @__PURE__ */ Object.freeze({
    bech32: "bc",
    pubKeyHash: 0,
    scriptHash: 5,
    wif: 128
  });
  var TEST_NETWORK = /* @__PURE__ */ Object.freeze({
    bech32: "tb",
    pubKeyHash: 111,
    scriptHash: 196,
    wif: 239
  });
  function reverseObject(obj) {
    const res = /* @__PURE__ */ Object.create(null);
    for (const k in obj) {
      if (res[obj[k]] !== void 0)
        throw new Error("duplicate key");
      res[obj[k]] = k;
    }
    return res;
  }

  // node_modules/@scure/btc-signer/script.js
  var MAX_SCRIPT_BYTE_LENGTH = 520;
  var _0n9 = /* @__PURE__ */ BigInt(0);
  var _1n7 = /* @__PURE__ */ BigInt(1);
  var _2n6 = /* @__PURE__ */ BigInt(2);
  var _8n2 = /* @__PURE__ */ BigInt(8);
  var U8_MAX = /* @__PURE__ */ BigInt(255);
  var OP = /* @__PURE__ */ Object.freeze({
    OP_0: 0,
    PUSHDATA1: 76,
    PUSHDATA2: 77,
    PUSHDATA4: 78,
    "1NEGATE": 79,
    RESERVED: 80,
    OP_1: 81,
    OP_2: 82,
    OP_3: 83,
    OP_4: 84,
    OP_5: 85,
    OP_6: 86,
    OP_7: 87,
    OP_8: 88,
    OP_9: 89,
    OP_10: 90,
    OP_11: 91,
    OP_12: 92,
    OP_13: 93,
    OP_14: 94,
    OP_15: 95,
    OP_16: 96,
    // Control
    NOP: 97,
    VER: 98,
    IF: 99,
    NOTIF: 100,
    VERIF: 101,
    VERNOTIF: 102,
    ELSE: 103,
    ENDIF: 104,
    VERIFY: 105,
    RETURN: 106,
    // Stack
    TOALTSTACK: 107,
    FROMALTSTACK: 108,
    "2DROP": 109,
    "2DUP": 110,
    "3DUP": 111,
    "2OVER": 112,
    "2ROT": 113,
    "2SWAP": 114,
    IFDUP: 115,
    DEPTH: 116,
    DROP: 117,
    DUP: 118,
    NIP: 119,
    OVER: 120,
    PICK: 121,
    ROLL: 122,
    ROT: 123,
    SWAP: 124,
    TUCK: 125,
    // Splice
    CAT: 126,
    SUBSTR: 127,
    LEFT: 128,
    RIGHT: 129,
    SIZE: 130,
    // Boolean logic
    INVERT: 131,
    AND: 132,
    OR: 133,
    XOR: 134,
    EQUAL: 135,
    EQUALVERIFY: 136,
    RESERVED1: 137,
    RESERVED2: 138,
    // Numbers
    "1ADD": 139,
    "1SUB": 140,
    "2MUL": 141,
    "2DIV": 142,
    NEGATE: 143,
    ABS: 144,
    NOT: 145,
    "0NOTEQUAL": 146,
    ADD: 147,
    SUB: 148,
    MUL: 149,
    DIV: 150,
    MOD: 151,
    LSHIFT: 152,
    RSHIFT: 153,
    BOOLAND: 154,
    BOOLOR: 155,
    NUMEQUAL: 156,
    NUMEQUALVERIFY: 157,
    NUMNOTEQUAL: 158,
    LESSTHAN: 159,
    GREATERTHAN: 160,
    LESSTHANOREQUAL: 161,
    GREATERTHANOREQUAL: 162,
    MIN: 163,
    MAX: 164,
    WITHIN: 165,
    // Crypto
    RIPEMD160: 166,
    SHA1: 167,
    SHA256: 168,
    HASH160: 169,
    HASH256: 170,
    CODESEPARATOR: 171,
    CHECKSIG: 172,
    CHECKSIGVERIFY: 173,
    CHECKMULTISIG: 174,
    CHECKMULTISIGVERIFY: 175,
    // Expansion
    NOP1: 176,
    CHECKLOCKTIMEVERIFY: 177,
    CHECKSEQUENCEVERIFY: 178,
    NOP4: 179,
    NOP5: 180,
    NOP6: 181,
    NOP7: 182,
    NOP8: 183,
    NOP9: 184,
    NOP10: 185,
    // BIP 342
    CHECKSIGADD: 186,
    // Invalid
    INVALID: 255
  });
  var OPNames = /* @__PURE__ */ (() => Object.freeze(reverseObject(OP)))();
  function ScriptNum(bytesLimit = 6, forceMinimal = false) {
    return wrap({
      encodeStream: (w, value) => {
        if (value === _0n9)
          return;
        const neg = value < 0;
        const val = BigInt(value);
        const nums = [];
        for (let abs = neg ? -val : val; abs; abs >>= _8n2)
          nums.push(Number(abs & U8_MAX));
        if (nums[nums.length - 1] >= 128)
          nums.push(neg ? 128 : 0);
        else if (neg)
          nums[nums.length - 1] |= 128;
        w.bytes(new Uint8Array(nums));
      },
      decodeStream: (r) => {
        const len = r.leftBytes;
        if (len > bytesLimit)
          throw new Error(`ScriptNum: number (${len}) bigger than limit=${bytesLimit}`);
        if (len === 0)
          return _0n9;
        const data = r.bytes(len);
        if (forceMinimal) {
          if ((data[len - 1] & 127) === 0) {
            if (len <= 1 || (data[len - 2] & 128) === 0)
              throw new Error("Non-minimally encoded ScriptNum");
          }
        }
        let res = _0n9;
        for (let i = 0; i < len; ++i)
          res |= BigInt(data[i]) << _8n2 * BigInt(i);
        if (data[len - 1] >= 128) {
          res &= _2n6 ** BigInt(len * 8) - _1n7 >> _1n7;
          res = -res;
        }
        return res;
      }
    });
  }
  function OpToNum(op, bytesLimit = 4, forceMinimal = true) {
    if (typeof op === "number")
      return op;
    if (isBytes5(op)) {
      try {
        const val = ScriptNum(bytesLimit, forceMinimal).decode(op);
        if (val > Number.MAX_SAFE_INTEGER || val < -Number.MAX_SAFE_INTEGER)
          return;
        return Number(val);
      } catch (e) {
        return;
      }
    }
    return;
  }
  var scriptPushLen = (op, read) => {
    if (!(OP.OP_0 < op && op <= OP.PUSHDATA4))
      return;
    if (op < OP.PUSHDATA1)
      return op;
    if (op === OP.PUSHDATA1)
      return read(1);
    if (op === OP.PUSHDATA2)
      return read(2);
    if (op === OP.PUSHDATA4)
      return read(4);
    throw new Error("Should be not possible");
  };
  var Script = /* @__PURE__ */ (() => Object.freeze(wrap({
    encodeStream: (w, value) => {
      aarray2(value, "value");
      for (let o of value) {
        if (typeof o === "string") {
          const op = OP[o];
          if (typeof op !== "number")
            throw new Error(`Unknown opcode=${o}`);
          w.byte(op);
          continue;
        } else if (typeof o === "number") {
          if (o === 0) {
            w.byte(0);
            continue;
          } else if (o === -1) {
            w.byte(OP["1NEGATE"]);
            continue;
          } else if (1 <= o && o <= 16) {
            w.byte(OP.OP_1 - 1 + o);
            continue;
          }
        }
        if (typeof o === "number")
          o = ScriptNum().encode(BigInt(o));
        abytes2(o, void 0, "value");
        const len = o.length;
        if (len < OP.PUSHDATA1)
          w.byte(len);
        else if (len <= 255) {
          w.byte(OP.PUSHDATA1);
          w.byte(len);
        } else if (len <= 65535) {
          w.byte(OP.PUSHDATA2);
          w.bytes(U16LE.encode(len));
        } else {
          w.byte(OP.PUSHDATA4);
          w.bytes(U32LE.encode(len));
        }
        w.bytes(o);
      }
    },
    decodeStream: (r) => {
      const out = [];
      while (!r.isEnd()) {
        const cur = r.byte();
        const len = scriptPushLen(cur, (bytes) => {
          if (bytes === 1)
            return U8.decodeStream(r);
          if (bytes === 2)
            return U16LE.decodeStream(r);
          return U32LE.decodeStream(r);
        });
        if (len !== void 0) {
          out.push(r.bytes(len));
        } else if (cur === 0) {
          out.push(0);
        } else if (OP.OP_1 <= cur && cur <= OP.OP_16) {
          out.push(cur - (OP.OP_1 - 1));
        } else {
          const op = OPNames[cur];
          if (op === void 0)
            throw new Error(`Unknown opcode=${cur.toString(16)}`);
          out.push(op);
        }
      }
      return out;
    }
  })))();

  // node_modules/@scure/btc-signer/payment.js
  var P2A_PROGRAM = /* @__PURE__ */ Uint8Array.from([78, 115]);
  var OutP2A = {
    encode(from) {
      if (from.length !== 2 || from[0] !== 1 || !isBytes5(from[1]) || !equalBytes2(from[1], P2A_PROGRAM))
        return;
      return { type: "p2a", script: Script.encode(from) };
    },
    decode: (to) => {
      if (to.type !== "p2a")
        return;
      return [1, Uint8Array.from(P2A_PROGRAM)];
    }
  };
  function isValidPubkey(pub, type) {
    try {
      validatePubkey(pub, type);
      return true;
    } catch (e) {
      return false;
    }
  }
  var OutPK = {
    encode(from) {
      if (from.length !== 2 || !isBytes5(from[0]) || !isValidPubkey(from[0], PubT.ecdsa) || from[1] !== "CHECKSIG")
        return;
      return { type: "pk", pubkey: from[0] };
    },
    decode: (to) => {
      if (to.type !== "pk")
        return;
      return [to.pubkey, "CHECKSIG"];
    }
  };
  var OutPKH = {
    encode(from) {
      if (from.length !== 5 || from[0] !== "DUP" || from[1] !== "HASH160" || !isBytes5(from[2]))
        return;
      if (from[2].length !== 20)
        return;
      if (from[3] !== "EQUALVERIFY" || from[4] !== "CHECKSIG")
        return;
      return { type: "pkh", hash: from[2] };
    },
    // OutScript validates `pkh.hash` before this branch emits the canonical
    // `DUP HASH160 <hash> EQUALVERIFY CHECKSIG` script.
    decode: (to) => to.type === "pkh" ? ["DUP", "HASH160", to.hash, "EQUALVERIFY", "CHECKSIG"] : void 0
  };
  var OutSH = {
    encode(from) {
      if (from.length !== 3 || from[0] !== "HASH160" || !isBytes5(from[1]) || from[2] !== "EQUAL")
        return;
      if (from[1].length !== 20)
        return;
      return { type: "sh", hash: from[1] };
    },
    // OutScript validates `sh.hash` before this branch emits the canonical
    // `HASH160 <hash> EQUAL` script.
    decode: (to) => to.type === "sh" ? ["HASH160", to.hash, "EQUAL"] : void 0
  };
  var OutWSH = {
    encode(from) {
      if (from.length !== 2 || from[0] !== 0 || !isBytes5(from[1]))
        return;
      if (from[1].length !== 32)
        return;
      return { type: "wsh", hash: from[1] };
    },
    // OutScript validates `wsh.hash` before this branch emits the canonical
    // version-0 32-byte witness program.
    decode: (to) => to.type === "wsh" ? [0, to.hash] : void 0
  };
  var OutWPKH = {
    encode(from) {
      if (from.length !== 2 || from[0] !== 0 || !isBytes5(from[1]))
        return;
      if (from[1].length !== 20)
        return;
      return { type: "wpkh", hash: from[1] };
    },
    // OutScript validates `wpkh.hash` before this branch emits the canonical
    // version-0 20-byte witness program.
    decode: (to) => to.type === "wpkh" ? [0, to.hash] : void 0
  };
  var OutMS = {
    encode(from) {
      const last = from.length - 1;
      if (from[last] !== "CHECKMULTISIG")
        return;
      const m = from[0];
      const n = from[last - 1];
      if (typeof m !== "number" || typeof n !== "number")
        return;
      const pubkeys = from.slice(1, -2);
      if (n !== pubkeys.length)
        return;
      for (const pub of pubkeys)
        if (!isBytes5(pub) || !isValidPubkey(pub, PubT.ecdsa))
          return;
      if (!Number.isSafeInteger(m) || m < 1 || m > n)
        return;
      return { type: "ms", m, pubkeys };
    },
    // checkmultisig(n, ..pubkeys, m)
    decode: (to) => (
      // OutScript validates multisig pubkeys and `0 < m <= n <= 16`.
      // This branch only emits the canonical `m <pubkeys...> n CHECKMULTISIG`
      // script.
      to.type === "ms" ? [to.m, ...to.pubkeys, to.pubkeys.length, "CHECKMULTISIG"] : void 0
    )
  };
  var OutTR = {
    encode(from) {
      if (from.length !== 2 || from[0] !== 1 || !isBytes5(from[1]) || from[1].length !== 32)
        return;
      if (!isValidPubkey(from[1], PubT.schnorr))
        return;
      return { type: "tr", pubkey: from[1] };
    },
    // OutScript validates `tr.pubkey` before this branch emits the canonical
    // version-1 32-byte witness program.
    decode: (to) => to.type === "tr" ? [1, to.pubkey] : void 0
  };
  var OutTRNS = {
    encode(from) {
      const last = from.length - 1;
      if (from[last] !== "CHECKSIG")
        return;
      const pubkeys = [];
      for (let i = 0; i < last; i++) {
        const elm = from[i];
        if (i & 1) {
          if (elm !== "CHECKSIGVERIFY" || i === last - 1)
            return;
          continue;
        }
        if (!isBytes5(elm) || !isValidPubkey(elm, PubT.schnorr))
          return;
        pubkeys.push(elm);
      }
      if (!pubkeys.length || pubkeys.length > 999)
        return;
      return { type: "tr_ns", pubkeys };
    },
    decode: (to) => {
      if (to.type !== "tr_ns")
        return;
      const out = [];
      for (let i = 0; i < to.pubkeys.length - 1; i++)
        out.push(to.pubkeys[i], "CHECKSIGVERIFY");
      out.push(to.pubkeys[to.pubkeys.length - 1], "CHECKSIG");
      return out;
    }
  };
  var OutTRMS = {
    encode(from) {
      const last = from.length - 1;
      if (from[last] !== "NUMEQUAL" || from[1] !== "CHECKSIG")
        return;
      const pubkeys = [];
      const m = OpToNum(from[last - 1]);
      if (typeof m !== "number")
        return;
      for (let i = 0; i < last - 1; i++) {
        const elm = from[i];
        if (i & 1) {
          if (elm !== (i === 1 ? "CHECKSIG" : "CHECKSIGADD"))
            return;
          continue;
        }
        if (!isBytes5(elm) || !isValidPubkey(elm, PubT.schnorr))
          return;
        pubkeys.push(elm);
      }
      if (!Number.isSafeInteger(m) || m < 1 || m > pubkeys.length || pubkeys.length > 999)
        return;
      return { type: "tr_ms", pubkeys, m };
    },
    decode: (to) => {
      if (to.type !== "tr_ms")
        return;
      const out = [to.pubkeys[0], "CHECKSIG"];
      for (let i = 1; i < to.pubkeys.length; i++)
        out.push(to.pubkeys[i], "CHECKSIGADD");
      out.push(to.m, "NUMEQUAL");
      return out;
    }
  };
  var OutUnknown = {
    encode(from) {
      return { type: "unknown", script: Script.encode(from) };
    },
    decode: (to) => (
      // This reparses `unknown.script` through the semantic Script codec, so raw
      // bytes must still be syntactically parseable and may canonicalize on re-encode.
      to.type === "unknown" ? Script.decode(to.script) : void 0
    )
  };
  var OutScripts = /* @__PURE__ */ (() => [
    // Order is semantic: specific structured coders run first and the catch-all
    // unknown fallback must stay last.
    OutP2A,
    OutPK,
    OutPKH,
    OutSH,
    OutWSH,
    OutWPKH,
    OutMS,
    OutTR,
    OutTRNS,
    OutTRMS,
    OutUnknown
  ])();
  var _OutScript = /* @__PURE__ */ (() => apply(Script, coders.match(OutScripts)))();
  var OutScript = /* @__PURE__ */ (() => Object.freeze(validate(_OutScript, (i) => {
    if (i.type === "pk" && !isValidPubkey(i.pubkey, PubT.ecdsa))
      throw new Error("OutScript/pk: wrong key");
    if ((i.type === "pkh" || i.type === "sh" || i.type === "wpkh") && (!isBytes5(i.hash) || i.hash.length !== 20))
      throw new Error(`OutScript/${i.type}: wrong hash`);
    if (i.type === "wsh" && (!isBytes5(i.hash) || i.hash.length !== 32))
      throw new Error(`OutScript/wsh: wrong hash`);
    if (i.type === "tr" && (!isBytes5(i.pubkey) || !isValidPubkey(i.pubkey, PubT.schnorr)))
      throw new Error("OutScript/tr: wrong taproot public key");
    if (i.type === "ms" || i.type === "tr_ns" || i.type === "tr_ms") {
      if (!Array.isArray(i.pubkeys))
        throw new Error("OutScript/multisig: wrong pubkeys array");
    }
    if (i.type === "ms") {
      const n = i.pubkeys.length;
      for (const p of i.pubkeys)
        if (!isValidPubkey(p, PubT.ecdsa))
          throw new Error("OutScript/multisig: wrong pubkey");
      anumber(i.m, "m");
      if (i.m <= 0 || n > 16 || i.m > n)
        throw new Error("OutScript/multisig: invalid params");
    }
    if (i.type === "tr_ns" || i.type === "tr_ms") {
      const n = i.pubkeys.length;
      if (n > 999)
        throw new Error(`OutScript/${i.type}: invalid params`);
      for (const p of i.pubkeys)
        if (!isValidPubkey(p, PubT.schnorr))
          throw new Error(`OutScript/${i.type}: wrong pubkey`);
    }
    if (i.type === "tr_ms") {
      const n = i.pubkeys.length;
      anumber(i.m, "m");
      if (i.m <= 0 || i.m > n)
        throw new Error("OutScript/tr_ms: invalid params");
    }
    return i;
  })))();
  var _WitnessOutScript = /* @__PURE__ */ (() => Object.freeze(wrap({
    encodeStream: (w, value) => OutScript.encodeStream(w, value),
    decodeStream: (r) => {
      const raw = r.bytes(r.leftBytes);
      const out = OutScript.decode(raw);
      if (out && (out.type === "p2a" || out.type === "wpkh" || out.type === "wsh" || out.type === "tr") && !equalBytes2(raw, OutScript.encode(out)))
        throw new Error("OutScript: non-canonical witness program");
      return out;
    }
  })))();
  function checkWSH(s, witnessScript) {
    if (!equalBytes2(s.hash, sha2562(witnessScript)))
      throw new Error("checkScript: wsh wrong witnessScript hash");
    const w = OutScript.decode(witnessScript);
    if (w.type === "tr" || w.type === "tr_ns" || w.type === "tr_ms")
      throw new Error(`checkScript: P2${w.type} cannot be wrapped in P2SH`);
    if (w.type === "wpkh" || w.type === "wsh" || w.type === "sh")
      throw new Error(`checkScript: P2${w.type} cannot be wrapped in P2WSH`);
  }
  function checkScript(script, redeemScript, witnessScript) {
    let hasWsh = false;
    let r = void 0;
    if (script) {
      const s = _WitnessOutScript.decode(script);
      if (s.type === "tr_ns" || s.type === "tr_ms" || s.type === "ms" || s.type == "pk")
        throw new Error(`checkScript: non-wrapped ${s.type}`);
      if (redeemScript) {
        if (s.type !== "sh")
          throw new Error("checkScript: redeemScript without P2SH");
        if (!equalBytes2(s.hash, hash1602(redeemScript)))
          throw new Error("checkScript: sh wrong redeemScript hash");
        r = _WitnessOutScript.decode(redeemScript);
        if (r?.type === "tr" || r?.type === "tr_ns" || r?.type === "tr_ms")
          throw new Error(`checkScript: P2${r.type} cannot be wrapped in P2SH`);
        if (r?.type === "sh")
          throw new Error("checkScript: P2SH cannot be wrapped in P2SH");
      }
      if (s.type === "wsh") {
        hasWsh = true;
        if (witnessScript)
          checkWSH(s, witnessScript);
      }
    }
    if (redeemScript) {
      if (r === void 0)
        r = _WitnessOutScript.decode(redeemScript);
      if (r?.type === "wsh") {
        hasWsh = true;
        if (witnessScript)
          checkWSH(r, witnessScript);
      }
    }
    if (witnessScript && !hasWsh)
      throw new Error("checkScript: witnessScript without P2WSH");
  }
  function uniqPubkey(pubkeys, type) {
    const map = {};
    for (const pub of pubkeys) {
      validatePubkey(pub, type);
      let normalized = pub;
      if (type === PubT.ecdsa && pub.length === 65) {
        normalized = new Uint8Array(33);
        normalized[0] = 2 | pub[64] & 1;
        normalized.set(pub.subarray(1, 33), 1);
      }
      const key = hex.encode(normalized);
      if (map[key])
        throw new Error(`Multisig: non-uniq pubkey: ${pubkeys.map(hex.encode)}`);
      map[key] = true;
    }
  }
  var p2pkh = (publicKey, network = NETWORK) => {
    if (!isValidPubkey(publicKey, PubT.ecdsa))
      throw new Error("P2PKH: invalid publicKey");
    const hash = hash1602(publicKey);
    return {
      type: "pkh",
      script: OutScript.encode({ type: "pkh", hash }),
      address: Address(network).encode({ type: "pkh", hash }),
      hash
    };
  };
  var checkCanonicalScript = (script, name, allowNonCanonicalScript) => {
    if (allowNonCanonicalScript)
      return;
    const decoded = Script.decode(script);
    const nonMinimalNumber = decoded.some((op) => isBytes5(op) && op.length === 1 && (1 <= op[0] && op[0] <= 16 || op[0] === 129));
    if (nonMinimalNumber || !equalBytes2(script, Script.encode(decoded))) {
      const wrapper = name === "redeemScript" ? "P2SH" : "P2WSH";
      throw new Error(`${wrapper}: non-canonical ${name}`);
    }
  };
  var p2sh = (child, network = NETWORK, allowNonCanonicalScript = false) => {
    validateObject2(child, {}, {}, "child");
    const c = child;
    const cs = c.script;
    if (!isBytes5(cs))
      throw new Error(`Wrong script: ${typeof c.script}, expected Uint8Array`);
    if (cs.length > MAX_SCRIPT_BYTE_LENGTH)
      throw new Error(`P2SH: redeemScript exceeds ${MAX_SCRIPT_BYTE_LENGTH}-byte push limit: len=${cs.length}`);
    checkCanonicalScript(cs, "redeemScript", allowNonCanonicalScript);
    const hash = hash1602(cs);
    const out = { type: "sh", hash };
    const script = OutScript.encode(out);
    const address = Address(network).encode(out);
    checkScript(script, cs, c.witnessScript);
    if (c.witnessScript) {
      return {
        type: "sh",
        redeemScript: cs,
        script,
        address,
        hash,
        witnessScript: c.witnessScript
      };
    } else {
      return {
        type: "sh",
        redeemScript: cs,
        script,
        address,
        hash
      };
    }
  };
  var p2wsh = (child, network = NETWORK, allowNonCanonicalScript = false) => {
    validateObject2(child, {}, {}, "child");
    const cs = child.script;
    if (!isBytes5(cs))
      throw new Error(`Wrong script: ${typeof cs}, expected Uint8Array`);
    if (cs.length > 1e4)
      throw new Error("P2WSH: witnessScript exceeds 10,000 bytes");
    checkCanonicalScript(cs, "witnessScript", allowNonCanonicalScript);
    const hash = sha2562(cs);
    const script = OutScript.encode({ type: "wsh", hash });
    checkScript(script, void 0, cs);
    return {
      type: "wsh",
      witnessScript: cs,
      script,
      address: Address(network).encode({ type: "wsh", hash }),
      hash
    };
  };
  var p2wpkh = (publicKey, network = NETWORK) => {
    if (!isValidPubkey(publicKey, PubT.ecdsa))
      throw new Error("P2WPKH: invalid publicKey");
    if (publicKey.length === 65)
      throw new Error("P2WPKH: uncompressed public key");
    const hash = hash1602(publicKey);
    return {
      type: "wpkh",
      script: OutScript.encode({ type: "wpkh", hash }),
      address: Address(network).encode({ type: "wpkh", hash }),
      hash
    };
  };
  var p2ms = (m, pubkeys, allowSamePubkeys = false) => {
    if (!allowSamePubkeys)
      uniqPubkey(pubkeys, PubT.ecdsa);
    return {
      type: "ms",
      script: OutScript.encode({ type: "ms", pubkeys, m })
    };
  };
  var base58check2 = /* @__PURE__ */ createBase58check(sha2562);
  function validateWitness(version, data) {
    if (data.length < 2 || data.length > 40)
      throw new Error("Witness: invalid length");
    if (version > 16)
      throw new Error("Witness: invalid version");
    if (version === 0 && !(data.length === 20 || data.length === 32))
      throw new Error("Witness: invalid length for version");
  }
  function programToWitness(version, data, network = NETWORK) {
    validateWitness(version, data);
    const coder = version === 0 ? bech32 : bech32m;
    return coder.encode(network.bech32, [version].concat(coder.toWords(data)));
  }
  function formatKey(hashed, prefix) {
    return base58check2.encode(concatBytes4(Uint8Array.from(prefix), hashed));
  }
  function WIF(network = NETWORK) {
    return {
      encode(privKey) {
        abytes2(privKey, 32, "privKey");
        const compressed = concatBytes4(privKey, new Uint8Array([1]));
        return formatKey(compressed.subarray(0, 33), [network.wif]);
      },
      decode(wif) {
        let parsed = base58check2.decode(wif);
        if (parsed[0] !== network.wif)
          throw new Error("Wrong WIF prefix");
        parsed = parsed.subarray(1);
        if (parsed.length !== 33)
          throw new Error("Wrong WIF length");
        if (parsed[32] !== 1)
          throw new Error("Wrong WIF postfix");
        return parsed.subarray(0, -1);
      }
    };
  }
  function Address(network = NETWORK) {
    validateObject2(network, {}, {}, "network");
    return {
      encode(from) {
        validateObject2(from, {}, {}, "from");
        const { type } = from;
        astring2(type, "from.type");
        if (type === "wpkh")
          return programToWitness(0, from.hash, network);
        else if (type === "wsh")
          return programToWitness(0, from.hash, network);
        else if (type === "tr")
          return programToWitness(1, from.pubkey, network);
        else if (type === "p2a")
          return programToWitness(1, P2A_PROGRAM, network);
        else if (type === "pkh")
          return formatKey(from.hash, [network.pubKeyHash]);
        else if (type === "sh")
          return formatKey(from.hash, [network.scriptHash]);
        throw new Error(`Unknown address type=${type}`);
      },
      decode(address) {
        astring2(address, "address");
        if (address.length < 14 || address.length > 74)
          throw new Error("Invalid address length");
        if (network.bech32 && address.toLowerCase().startsWith(`${network.bech32}1`)) {
          let res;
          try {
            res = bech32.decode(address);
            if (res.words[0] !== 0)
              throw new Error(`bech32: wrong version=${res.words[0]}`);
          } catch (_) {
            res = bech32m.decode(address);
            if (res.words[0] === 0)
              throw new Error(`bech32m: wrong version=${res.words[0]}`);
          }
          if (res.prefix !== network.bech32)
            throw new Error(`wrong bech32 prefix=${res.prefix}`);
          const [version, ...program] = res.words;
          const data2 = bech32.fromWords(program);
          validateWitness(version, data2);
          if (version === 0 && data2.length === 32)
            return { type: "wsh", hash: data2 };
          else if (version === 0 && data2.length === 20)
            return { type: "wpkh", hash: data2 };
          else if (version === 1 && data2.length === 32)
            return { type: "tr", pubkey: data2 };
          else if (version === 1 && equalBytes2(data2, P2A_PROGRAM))
            return { type: "p2a", script: Script.encode([1, data2]) };
          else
            throw new Error("Unknown witness program");
        }
        const data = base58check2.decode(address);
        if (data.length !== 21)
          throw new Error("Invalid base58 address");
        if (data[0] === network.pubKeyHash) {
          return { type: "pkh", hash: data.slice(1) };
        } else if (data[0] === network.scriptHash) {
          return {
            type: "sh",
            hash: data.slice(1)
          };
        }
        throw new Error(`Invalid address prefix=${data[0]}`);
      }
    };
  }

  // src/mnemonic/bip32-app.mjs
  function bufferLike(bytes) {
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const hex2 = () => bytesToHex(u8);
    return {
      length: u8.length,
      [Symbol.iterator]: u8[Symbol.iterator].bind(u8),
      toString(enc) {
        if (enc === "hex") return hex2();
        if (enc === "base64") {
          let bin = "";
          for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
          return btoa(bin);
        }
        return `[Uint8Array ${u8.length}]`;
      },
      slice(...args) {
        return bufferLike(u8.slice(...args));
      }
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
    if (!n || typeof n !== "object") return NETWORK;
    if (n.bech32 === "bcrt") {
      return { bech32: "bcrt", pubKeyHash: 111, scriptHash: 196, wif: 239 };
    }
    if (n.bech32 === "tb" || n.pubKeyHash === 111) {
      return TEST_NETWORK;
    }
    return {
      bech32: n.bech32 || "bc",
      pubKeyHash: n.pubKeyHash ?? 0,
      scriptHash: n.scriptHash ?? 5,
      wif: n.wif ?? 128
    };
  }
  function versionsFromNetwork(network) {
    const b = network?.bip32;
    if (!b) {
      return { private: 76066276, public: 76067358 };
    }
    return { private: b.private, public: b.public };
  }
  var ScalarRef = class {
    constructor(bytes) {
      this._bytes = bytes;
    }
    toBuffer(len) {
      let b = this._bytes;
      if (len === 32) b = padPrivateKey32(b);
      return bufferLike(b);
    }
  };
  var CompatKeyPair = class {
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
  };
  function pubFromPriv(priv, compressed) {
    return secp256k1.getPublicKey(priv, compressed);
  }
  function compatFromHd(hd, network) {
    return new CompatHDNode(hd, network);
  }
  var CompatHDNode = class {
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
  };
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
      privateKey: hd.privateKey
    });
    return rebaked.privateExtendedKey;
  }
  function fromSeedHex(seedHex, network) {
    const seed = hexToBytes(seedHex);
    const versions = versionsFromNetwork(network);
    const hd = HDKey.fromMasterSeed(seed, versions);
    return compatFromHd(hd, network);
  }
  function fromBase58(base582, network) {
    const versions = versionsFromNetwork(network);
    const hd = HDKey.fromExtendedKey(base582, versions);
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
  function addHexPrefix(hex2) {
    return hex2.startsWith("0x") ? hex2 : `0x${hex2}`;
  }
  function bufferToHex(buf) {
    if (buf instanceof Uint8Array) return addHexPrefix(bytesToHex(buf));
    if (buf && typeof buf.toString === "function") return addHexPrefix(buf.toString("hex"));
    return addHexPrefix(bytesToHex(new Uint8Array(buf)));
  }
  var eth = {
    importPublic,
    publicToAddress,
    toChecksumAddress,
    addHexPrefix,
    bufferToHex,
    keccak256: (data) => keccak_256(data)
  };
  function isBtcCoinName(name) {
    return name === "BTC - Bitcoin" || name === "BTC - Bitcoin Testnet" || name === "BTC - Bitcoin RegTest";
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
    isP2wshInP2sh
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
  var HDNode = { fromSeedHex, fromBase58 };
  function uncompressedPubkeyFromPrivate(priv) {
    const bytes = padPrivateKey32(toU8(priv));
    return secp256k1.getPublicKey(bytes, false);
  }
  return __toCommonJS(bip32_app_exports);
})();

; (function (exports) {
  if (typeof window !== "undefined") {
    window.Bip32Scure = exports;
  }
})(__bip32ScureExports);

