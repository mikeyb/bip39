# Security Audit & Modernization Report: `mikeyb/bip39`

- **Repository:** `mikeyb/bip39` (fork of `iancoleman/bip39` v0.5.6)
- **Audited Base Commit:** `f9de333556be55c44da58aeea4980a0dd10c9c5e` (`master`)
- **Deliverable Branch:** `audit/2026-12`
- **Audit Date:** 2026-12-02 / 2026-12-03
- **Audit Scope:** Audit and planning pass only — zero product code modified, zero PRs opened, `master` untouched.

---

## 1. Security Audit Report

### 1.1 Run Profile, Scope, and Methodology

- **Audit Profile:** `standard` (full recon + coverage ledger, coverage-led hunting across 2 waves, two independent Coverage Critic reviews, independent Phase 3 validation, Phase 4 schema validation, fresh Phase 5 verification + Phase 5b verification of Phase 5 replacements).
- **Budget:** Unlimited (`budget: null`), `run_status: complete`.
- **Agents Executed:** 16 reconnaissance/hunting runs across Wave 1 and Wave 2 (10 consolidated active hunter runs covering all 16 coverage units after initial sub-unit splits), 2 Coverage Critic reviews, 17 independent Phase 3 candidate verifiers (`verifier-01`..`verifier-17`), 17 independent Phase 5 record verifiers (13 `verified` verbatim, 4 `replace`), and 4 fresh Phase 5b replacement verifiers (4 `verified`).
- **Scope Covered:** `src/` (`index.html`, `js/*`, `css/*`), `libs/` (`combined/*` + legacy subpackages), `tests/` (`package.json`, `package-lock.json`, `spec/*`), `compile.py`, `dev_env_setup.sh`, `release_process.md`, `readme.md`, `changelog.md`, `LICENSE`.
- **Execution Policy:** `sandboxed-source-and-local-only`. All checks ran offline (`unshare --net`) with sanitized environments, read-only source trees, scratch-only temporary files, and dummy mnemonics/seeds/keys only (never real user funds, live networks, or remote fetches).
- **Prior Runs Used:** None (first audit on this repository).
- **Companion Modules Selected:** `CLIENT-SIDE.md`, `SUPPLY-CHAIN-AND-RELEASE.md` (plus core `ATTACK-CLASSES.md`). Excluded modules: `MEMORY-SAFETY-AND-BINARY.md`, `AI-AND-LLM.md`, `WEB-PROTOCOL-AND-AUTH.md`, `CLOUD-AND-DEPLOYMENT.md`, `PROTOCOLS-RPC-AND-MESSAGING.md`, `RESOURCE-EXHAUSTION-AND-AVAILABILITY.md`, `DATA-ISOLATION-AND-LIFECYCLE.md`, `DESKTOP-MOBILE-AND-LOCAL-IPC.md`.
- **Deferred / Out-of-Scope Limits:** External `curl`/`wget` URLs in `dev_env_setup.sh` were audited statically without fetching remote hosts; full Selenium/Firefox Nightly execution in `tests/spec/tests.js` could not run offline because `tests/node_modules/` is absent, so all vector and DOM checks were verified directly in Node v22.23.5 and headless Chromium v157 harnesses against local `src/` and compiled `bip39-standalone.html`.

### 1.2 Security Posture Summary

`mikeyb/bip39` inherits the v0.5.6 `iancoleman/bip39` codebase verbatim. On the core cryptographic happy path—generating an English mnemonic with `crypto.getRandomValues`, stretching with default 2048 PBKDF2-HMAC-SHA512 rounds, and deriving standard BIP44/BIP49/BIP84 Bitcoin or BIP44 Ethereum keys—the outputs match official BIP39/BIP32 vectors, and no `Math.random()` fallback or remote network exfiltration exists at runtime.

However, the audit confirmed **17 vulnerabilities** (**0 Critical, 5 High, 7 Medium, 5 Low**; **0 Needs Validation**) concentrated in three areas:

1. **Silent Key & Address Integrity Failures (Loss-of-Funds Risk):** Unvalidated custom PBKDF2 counts silently stretch keys with 1 or 1000 iterations (`High`); BIP85 index/byte inputs parse prefixes like `0x10` as `0` (`High`); BIP49/BIP84 SegWit tabs overwrite Ethereum, Ripple, and Bitcoin Cash addresses with Bitcoin `bc1`/`3...` addresses (`High`); Elastos derives account-0 addresses alongside account-1+ private keys (`High`) and mislabels BIP32 paths (`Medium`); switching to BCH/SLP/HNS/TRX retains the prior coin's version bytes (`Medium`); Litecoin's `Ltub` checkbox switches Litecoin Testnet onto mainnet (`Medium`); rejected derivation paths retain stale `bip32ExtendedKey` for "more rows" (`Medium`); XRP/SWTC/CSC private-key converters slice BIP38 ciphertexts into unrelated scalars (`Medium`); and unpadded `toBuffer()` serializations drop leading zeros on RSK/Tron/Cosmos keys (`Low`).
2. **Input Parsing & Mnemonic Recovery Defects:** NFC Korean mnemonics are rejected against the English wordlist because language detection runs before NFKD normalization (`Medium`); opening entropy details can reinterpret decimal-looking generator hex as Base10 (`Low`); zero-symbol entropy leaves the prior mnemonic active (`Low`); and a 1-in-1.43B split-card hash state reveals the full mnemonic on all three cards (`Low`).
3. **Supply Chain, Dependency & Release Integrity Risks:** `dev_env_setup.sh` pipes unverified remote installers and root apt keys without digest checks (`High`), `release_process.md` clearsigns prose notes rather than binding `bip39-standalone.html` via a detached signature or signed SHA-256 (`Medium`), and the Browserify bundle (`src/js/bip39-libs.js`, 3.52 MB) embeds deprecated `git://` pins alongside unmaintained/CVE-laden transitive libraries (`jsrsasign`, `axios`, `elliptic`, `lodash`, `crypto-js`, `jquery@3.2.1`).

### 1.3 Confirmed Findings Summary

| # | Severity | Title & Fingerprint | Primary Boundary / Location | Observed Result |
|---:|:---:|---|---|---|
| 1 | **HIGH** | Unvalidated custom PBKDF2 rounds silently become 1 or 1000 iterations (`bip39.pbkdf2.unvalidated-iteration-count`) | `src/index.html:133` | String and numeric 2048 each made 2048 HMAC-SHA512 calls and matched the published TREZOR seed c55257c360c07c72029aebc1b53c05ed0362ada38ead3e3e9efa3708e53495531f09a6987599d18264c1e1c92f2cf141630c7a3c4ab7c81b2f001698e7463b04 and Node crypto.pbkdf2Sync. |
| 2 | **HIGH** | Elastos rows keep the account-0 address when the BIP44 account changes (`coin-encoder/elastos-address-not-bound-to-account`) | `src/js/index.js:1524` | Account 0 and coin 2305 matched address EMccDcsn3SwPDcfeQMf3w7utqi8ioWYtkg, public key 02c936d5025b06acc283bf9562700279fd1ea3ce7ee204afca0c07be77bc3b4822, and private key 608f7e64b46a1df51ba6b5b38b0599196afd1f36572b1ec696d7aae65d05045d. |
| 3 | **HIGH** | Segwit encoding replaces coin-specific addresses for coins that borrow Bitcoin network parameters (`coin-encoder/segwit-replaces-coin-address`) | `src/js/index.js:2780` | The BIP44 Ethereum address and private key match tests.js, and the BIP44 Bitcoin Cash cashaddr is bitcoincash:qzlquk7w4hkudxypl4fgv8x279r754dkvur7jpcsps. |
| 4 | **HIGH** | VM setup script executes remote installers with no digest check (`dev_env_setup.sh:unverified-remote-exec`) | `dev_env_setup.sh:35` | The read-only scan of dev_env_setup.sh recorded integrity_token_present false, set_e false, and pipefail false. |
| 5 | **HIGH** | BIP85 index and byte length accept a numeric prefix and derive a different child (`src/js/index.js:calcBip85:parseInt-prefix`) | `src/index.html:379` | Index 0 produced girl mad pet galaxy egg matter matrix prison refuse sense ordinary nose, matching a direct BIP85 index-0 derivation. |
| 6 | **MEDIUM** | NFC Korean mnemonics are rejected against the English wordlist (`bip39.mnemonic.membership-before-nfkd`) | `src/index.html:241` | The NFC sentence was detected as english and findPhraseErrors returned "비닐 not in wordlist, did you mean able?". |
| 7 | **MEDIUM** | Ripple, Jingtum, and CasinoCoin private-key converters slice BIP38 ciphertext into a different scalar (`coin-encoder/base58-priv-slice-non-wif`) | `src/index.html:844` | The WIF path matched address rLTFnqbmCVPGx6VfaygdtuKWJgcN4v1zRS and scalar a869f16215c3cd7b6c5f448344bc8688cba70b734bbe189b2c48098a2c15dd53. |
| 8 | **MEDIUM** | BCH, SLP, Handshake, and Tron keep the previously selected network (`coin-encoder/unbound-network-version`) | `src/js/index.js:210` | The public test seed at m/44'/145'/0'/0/0 encodes under Bitcoin as address 1mW6fDEMjKrDHvLvoEsaeLxSCzZBf3Bfg, WIF prefix Kx, root prefix xprv, and cashaddr bitcoincash:qqyx49mu0kkn9ftfj6hje6g2wfer34yfnq5tahq3q6. |
| 9 | **MEDIUM** | Release signature does not bind bip39-standalone.html (`release_process.md:signature-omits-standalone-artifact`) | `release_process.md:19` | gpg --verify signature.txt.asc exited 0 and reported a good signature from verifier-12-fixture. |
| 10 | **MEDIUM** | Elastos rows label BIP44 keys with the active BIP32 path (`src/js/index.js:calcAddressForELA.bip32-path-label`) | `src/js/index.js:2719` | For the public BIP39 test seed of abandon x11 about with an empty passphrase, coin 2305, account 0, change 0, and index 0, the BIP32 row label is m/0/0. |
| 11 | **MEDIUM** | A rejected derivation path still supplies keys when more address rows are generated (`src/js/index.js:calcForDerivationPath:stale-bip32ExtendedKey`) | `src/js/index.js:165` | The extended key remained the m/0 key, while the extended-key fields stayed blank. |
| 12 | **MEDIUM** | Litecoin testnet prefix checkbox switches the network to mainnet (`src/js/index.js:litecoinUseLtubChanged.testnet`) | `src/js/index.js:3036` | Testnet produces mkpZhYtJu2r87Js3pDiWJDmPte2NRZ8bJV with pubKeyHash 111 and root prefix tprv. |
| 13 | **LOW** | Entropy with no usable symbols leaves the previous mnemonic on screen (`bip39.entropy.filtered-empty-keeps-prior-mnemonic`) | `src/js/index.js:151` | The hex value autodetected as hexadecimal, kept 128 bits, and Mnemonic.toMnemonic set the phrase to "abuse boss fly battle rubber wasp afraid hamster guide essence vibrant tattoo", after which phraseChanged ran. |
| 14 | **LOW** | Opening entropy details can reinterpret generator hex and replace the mnemonic (`bip39.entropy.generator-hex-autodetect-reparse`) | `src/js/index.js:697` | 17354137 autodetects as base 10, 24 bits truncated to 0, and yields no mnemonic, while toMnemonic of those bytes and explicit hexadecimal both yield blame present evidence. |
| 15 | **LOW** | A zero split-card seed prints the full mnemonic on every card (`bip39.entropy.split-card-lcg-zero-seed`) | `src/js/index.js:1827` | All three hash words produce seed 0. |
| 16 | **LOW** | RSK, Tron, and Cosmos-family private keys drop leading zero bytes (`coin-encoder/unpadded-private-scalar`) | `src/js/index.js:452` | toBuffer() is 31 bytes and toBuffer(32) is 32. |
| 17 | **LOW** | Derivation path checks accept empty segments and index 2^31 (`src/js/index.js:findDerivationPathErrors.isnan-depth-and-2e31`) | `src/js/index.js:1018` | m/44'//0, m/2147483648, and m/2147483648' returned no validation error. |

> Full trace, ordered evidence, conditions, payloads, observed outputs, and remediation diffs for all **12 High and Medium findings** are provided in [`audit/FINDINGS-DETAIL.md`](./FINDINGS-DETAIL.md). All 17 structured JSON records are in [`audit/findings.json`](./findings.json).

### 1.4 Confirmed Findings & Smallest Fixes (All 17)

#### 1. [HIGH] Unvalidated custom PBKDF2 rounds silently become 1 or 1000 iterations

- **Fingerprint:** `bip39.pbkdf2.unvalidated-iteration-count` | **Confidence:** `high` | **Likelihood:** `medium` | **Impact:** `high`
- **Source Locations:** `src/index.html:133`, `src/js/index.js:354`, `src/js/index.js:1783`, `src/js/jsbip39.js:33`, `src/js/jsbip39.js:149`, `src/js/sjcl-bip39.js:806`
- **Lower-Trust Principal / Trigger:** The operator enters a mnemonic and reads the seed and addresses this page derives, trusting the rounds field. With Custom selected, the page writes a seed stretched for 1 or 1000 iterations.
- **Conditions:** user_interaction: The operator enables Show entropy details and sets PBKDF2 rounds to Custom. data_state: Either the custom field is empty or not a positive integer, or a language whose Mnemonic object is not yet cached is used while the select value remains custom. English is cached at startup, so an already stored positive custom integer survives for English-only use. system_configuration: PBKDF2_ROUNDS is one global shared by the rounds control, the Mnemonic constructor, and toSeed.
- **Bounded Reproduction:** Load the page, enable Show entropy details, and choose Custom PBKDF2 rounds. Enter the official 12-word abandon mnemonic and passphrase TREZOR. Clear the custom field and compare the displayed seed with PBKDF2-HMAC-SHA512 at 1000 iterations. Enter 0 and compare it with 1 iteration. Enter 5000 and, while the language stays English, compare it with 5000 iterations. Set the custom field to 5000 or 2048, then choose a mnemonic language that has not been constructed. The page translates the phrase before toSeed, so the displayed seed is one iteration of the translated phrase rather than the count in the field. Paste the English abandon phrase back without changing rounds: English is already cached, the global stays the string custom, and the displayed seed matches the 1-iteration English seed. With the field left at 2048, the incompatibility banner stays hidden. (Payloads: `abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about`, `TREZOR`, `custom`, `<empty>`, `0`, `00`, `abc`, `5000`, `2048`, `4096`)
- **Observed Result:** String and numeric 2048 each made 2048 HMAC-SHA512 calls and matched the published TREZOR seed c55257c360c07c72029aebc1b53c05ed0362ada38ead3e3e9efa3708e53495531f09a6987599d18264c1e1c92f2cf141630c7a3c4ab7c81b2f001698e7463b04 and Node crypto.pbkdf2Sync. The string 4096 made 4096 calls and the string 5000 made 5000 calls, each matching Node at that count. The count custom made 1 call and matched the 1-iteration seed prefix 93b97bc5354ec701. An empty string, numeric 0, null, and undefined each made 1000 calls and matched the 1000-iteration seed prefix 68124db554a3e7ba. The strings 0, 00, and abc each made 1 call and matched the 1-iteration seed. After the count was 5000, constructing Mnemonic while the select value was custom replaced it with custom, and toSeed on the new mnemonic and on the cached English mnemonic performed 1 iteration. With the custom value 2048, loose equality hid the incompatibility banner and that banner was not recomputed after construction; the seed then matched 1 iteration rather than 2048. A negative count threw before any HMAC call and produced no seed. A custom count of 5000 used while English was already cached matched the 5000-iteration seed.
- **Impact & Priority Rationale:** The page shows a seed and addresses for 1 or 1000 iterations while the field still shows the operator's count. Funds sent to those addresses cannot be recovered with the recorded count or with a standard 2048-iteration BIP39 wallet. When the custom field was 2048, the incompatibility banner stays hidden because it is not recomputed after the constructor overwrite. The control is on the page under Show entropy details. Choosing Custom and clearing the field, entering 0, or then using a mnemonic language that has not been constructed yet is ordinary use of that control and changes the seed. Preset numeric options and an English-only positive custom integer still derive at the count stored in the global.
- **Smallest Source Fix:** Parse the rounds control into a positive integer and store that integer in PBKDF2_ROUNDS. Delete the Mnemonic constructor read of .pbkdf2-rounds, which is the only startup write today, so constructing another language cannot replace the integer with the string custom. Read the custom field or the selected preset at the end of init and again inside calcBip32RootKeyFromSeed before toSeed. Reject an empty, zero, negative, or non-numeric value before PBKDF2: set the global to null, null seed, bip32RootKey, and bip32ExtendedKey, and clear the displayed seed, addresses, extended keys, BIP49 and BIP84 account keys, and BIP85 field. Keep the custom input's hidden-class toggle. Return before calcForDerivationPath when derivation was rejected or the root key is null, so displayBip32Info cannot write a stale seed back. In sjcl, default the count only when it is undefined, require a finite integer of at least 1, and throw with new sjcl.exception.invalid. The current throw omits new, so the method returns undefined and that undefined is what is thrown.

Smallest fix in `src/js/jsbip39.js`:

```javascript
function parsePbkdf2Rounds(rounds) {
    var text = String(rounds);
    if (!/^[1-9][0-9]*$/.test(text)) {
        throw new Error("PBKDF2 rounds must be a positive integer");
    }
    var n = Number(text);
    if (!isFinite(n) || Math.floor(n) !== n || String(n) !== text || n > 9007199254740991) {
        throw new Error("PBKDF2 rounds must be a positive integer");
    }
    return n;
}

var Mnemonic = function(language) {
    var RADIX = 2048;
    // Remove the constructor's DOM lookup and the assignment
    // PBKDF2_ROUNDS = DOM.entropyContainer.find(".pbkdf2-rounds").val();

    // In toSeed, replace the pbkdf2 call with:
    var rounds = parsePbkdf2Rounds(PBKDF2_ROUNDS);
    var result = sjcl.misc.pbkdf2(mnemonicBits, passphraseBits, rounds, 512, hmacSHA512);
```

Smallest fix in `src/js/index.js`:

```javascript
function readPbkdf2Rounds() {
    var raw = DOM.pbkdf2Rounds.val() == "custom" ? DOM.pbkdf2CustomInput.val() : DOM.pbkdf2Rounds.val();
    try {
        return parsePbkdf2Rounds(raw);
    } catch (e) {
        return null;
    }
}
function rejectPbkdf2Rounds() {
    PBKDF2_ROUNDS = null;
    seed = null;
    bip32RootKey = null;
    bip32ExtendedKey = null;
    DOM.seed.val("");
    clearAddressesList();
    clearKeys();
    DOM.bip49accountXprv.val("");
    DOM.bip49accountXpub.val("");
    DOM.bip84accountXprv.val("");
    DOM.bip84accountXpub.val("");
    DOM.bip85Field.val("");
    ispbkdf2Rounds2048();
    showValidationError("PBKDF2 rounds must be a positive integer");
}
function applyPbkdf2Rounds() {
    var rounds = readPbkdf2Rounds();
    if (rounds == null) {
        rejectPbkdf2Rounds();
        return false;
    }
    PBKDF2_ROUNDS = rounds;
    ispbkdf2Rounds2048();
    return true;
}
function pbkdf2RoundsChanged() {
    if (DOM.pbkdf2Rounds.val() == "custom") {
        DOM.pbkdf2CustomInput.removeClass("hidden");
    } else {
        DOM.pbkdf2CustomInput.addClass("hidden");
    }
    if (!applyPbkdf2Rounds()) {
        return;
    }
    phraseChanged();
}
function calcBip32RootKeyFromSeed(phrase, passphrase) {
    if (!applyPbkdf2Rounds()) {
        return false;
    }
    seed = mnemonic.toSeed(phrase, passphrase);
    bip32RootKey = libs.bitcoin.HDNode.fromSeedHex(seed, network);
    if (isGRS())
        bip32RootKey = libs.groestlcoinjs.HDNode.fromSeedHex(seed, network);
    return true;
}
function phraseChanged() {
    showPending();
    setMnemonicLanguage();
    var phrase = DOM.phrase.val();
    var errorText = findPhraseErrors(phrase);
    if (errorText) {
        showValidationError(errorText);
        return;
    }
    var passphrase = DOM.passphrase.val();
    if (!calcBip32RootKeyFromSeed(phrase, passphrase)) {
        return;
    }
    calcForDerivationPath();
    calcBip85();
    showWordIndexes();
    writeSplitPhrase(phrase);
}
function tabChanged() {
    showPending();
    adjustNetworkForSegwit();
    var phrase = DOM.phrase.val();
    var seedText = DOM.seed.val();
    if (phrase != "") {
        var errorText = findPhraseErrors(phrase);
        if (errorText) {
            showValidationError(errorText);
            return;
        }
        var passphrase = DOM.passphrase.val();
        if (!calcBip32RootKeyFromSeed(phrase, passphrase)) {
            return;
        }
    }
    else if (seedText != "") {
        bip32RootKey = libs.bitcoin.HDNode.fromSeedHex(seedText, network);
        var rootKeyBase58 = bip32RootKey.toBase58();
        DOM.rootKey.val(rootKeyBase58);
    }
    else {
        var rootKeyBase58 = DOM.rootKey.val();
        var errorText = validateRootKey(rootKeyBase58);
        if (errorText) {
            showValidationError(errorText);
            return;
        }
        calcBip32RootKeyFromBase58(rootKeyBase58);
    }
    calcForDerivationPath();
}
function calcForDerivationPath() {
    if (!bip32RootKey) {
        clearDerivedKeys();
        clearAddressesList();
        return;
    }
    clearDerivedKeys();
    clearAddressesList();
    showPending();
    if (segwitSelected() && !networkHasSegwit()) {
        showSegwitUnavailable();
        hidePending();
        return;
    }
    showSegwitAvailable();
    var derivationPath = getDerivationPath();
    var errorText = findDerivationPathErrors(derivationPath);
    if (errorText) {
        showValidationError(errorText);
        return;
    }
    bip32ExtendedKey = calcBip32ExtendedKey(derivationPath);
    if (bip44TabSelected()) {
        displayBip44Info();
    }
    else if (bip49TabSelected()) {
        displayBip49Info();
    }
    else if (bip84TabSelected()) {
        displayBip84Info();
    }
    displayBip32Info();
}
// Last line of init(), after populateClientSelect():
applyPbkdf2Rounds();
```

Smallest fix in `src/js/sjcl-bip39.js`:

```javascript
sjcl.misc.pbkdf2 = function (password, salt, count, length, Prff) {
  if (count === undefined) count = 1000;
  count = Number(count);
  if (!isFinite(count) || count < 1 || Math.floor(count) !== count || count > 9007199254740991 || length < 0) {
    throw new sjcl.exception.invalid("invalid params to pbkdf2");
  }

  if (typeof password === "string") {
    password = sjcl.codec.utf8String.toBits(password);
  }

  if (typeof salt === "string") {
    salt = sjcl.codec.utf8String.toBits(salt);
  }

  Prff = Prff || sjcl.misc.hmac;

  var prf = new Prff(password),
      u, ui, i, j, k, out = [], b = sjcl.bitArray;

  for (k = 1; 32 * out.length < (length || 1); k++) {
    u = ui = prf.encrypt(b.concat(salt,[k]));

    for (i=1; i<count; i++) {
      ui = prf.encrypt(ui);
      for (j=0; j<ui.length; j++) {
        u[j] ^= ui[j];
      }
    }

    out = out.concat(u);
  }

  if (length) { out = b.clamp(out, length); }

  return out;
};
```

#### 2. [HIGH] Elastos rows keep the account-0 address when the BIP44 account changes

- **Fingerprint:** `coin-encoder/elastos-address-not-bound-to-account` | **Confidence:** `high` | **Likelihood:** `medium` | **Impact:** `high`
- **Source Locations:** `src/js/index.js:1524`, `src/js/index.js:3860`, `src/js/index.js:3862`, `src/js/index.js:3864`, `src/js/index.js:1536`
- **Lower-Trust Principal / Trigger:** The operator generates or enters a mnemonic, selects Elastos, and sets the BIP44 account field to 1 so the next account's receiving address can be funded.
- **Conditions:** user_interaction: The operator selects ELA - Elastos and sets the editable BIP44 account field to a non-zero value. Selection sets the readonly coin field to 2305. data_state: A BIP39 seed is available. Account 0 with coin 2305 still produces a matching address, public key, and private key.
- **Bounded Reproduction:** Derive the BIP39 seed of abandon abandon ability with PBKDF2-HMAC-SHA512, 2048 rounds, and an empty passphrase. Call getDerivedPublicKey(getMasterPublicKey(seed), 0, 0) and getAddress on that public key, and call getDerivedPrivateKey(seed, 2305, 1, 0, 0). Derive the compressed-public-key address of the account-1 private key and compare it with the address returned for the master public key. Also derive change/index from getAccountExtendedPublicKey(seed, 2305, 1). (Payloads: `abandon abandon ability`, `BIP44 account 1`, `BIP44 coin 2305`)
- **Observed Result:** Account 0 and coin 2305 matched address EMccDcsn3SwPDcfeQMf3w7utqi8ioWYtkg, public key 02c936d5025b06acc283bf9562700279fd1ea3ce7ee204afca0c07be77bc3b4822, and private key 608f7e64b46a1df51ba6b5b38b0599196afd1f36572b1ec696d7aae65d05045d. Account 1 kept that address and public key. The account-1 private key b75163119a5a8127a02bf60db7c92a729d539c6f1f5987dcef2404e93b83343f has compressed address ELFkmhJdwpsLEqLfwFufUkdKyC5EYgfzPm. Deriving from getAccountExtendedPublicKey(seed, 2305, 1) produced that same address and public key. A direct call with coin 118 at account 0 kept the coin-2305 address, and the private key's address was EZg4QfqizzrnfdNdsDs8TL2GdiYxwoXe8H. Coin 0 kept the account-0 match. Account 0 at index 1 stayed internally matched, while account 1 at change 1 still paired an account-0 address with the account-1 private key.
- **Impact & Priority Rationale:** The receiving address and public key in the row are the operator's account-0 key from the same seed, while the private key and the account extended public key belong to the selected account. A payment to the shown address cannot be spent with the private key shown in that row. The BIP44 tab is active by default and its account field is the normal editable control for a second account. Account 0 with the coin value 2305 set on Elastos selection still matches the published vector. The coin input is readonly, so a different coin type is a direct function argument rather than a normal control while Elastos stays selected.
- **Smallest Source Fix:** Derive the Elastos public key from getAccountExtendedPublicKey for the same coin and account used for the private key, then append the same change and index. That derivation reproduced the published account-0 vector and made account 1's address equal the address of the displayed private key. Add a regression for both rows. The reachable mismatch is the account field because the coin input is readonly and Elastos selection sets 2305. In the vendored helper, keep a literal coin type of 0: getAccountExtendedPublicKey passes 0 through, while getDerivedPrivateKey uses coinType||2305. Applying only the account-xpub change to coin 0 produced address ETFq1m1KqHAUurRGL5MqFzbcHA86PXXNTV while the private key stayed on EMccDcsn3SwPDcfeQMf3w7utqi8ioWYtkg.

Smallest fix in `src/js/index.js`:

```javascript
function calcAddressForELA(seed, coin, account, change, index) {
    if (!isELA()) {
        return;
    }
    var accountXpub = libs.elastosjs.getAccountExtendedPublicKey(seed, coin, account);
    var publicKey = libs.elastosjs.getDerivedPublicKey(accountXpub, change, index);
    return {
        privateKey: libs.elastosjs.getDerivedPrivateKey(seed, coin, account, change, index),
        publicKey: publicKey,
        address: libs.elastosjs.getAddress(publicKey.toString('hex'))
    };
}
```

#### 3. [HIGH] Segwit encoding replaces coin-specific addresses for coins that borrow Bitcoin network parameters

- **Fingerprint:** `coin-encoder/segwit-replaces-coin-address` | **Confidence:** `high` | **Likelihood:** `medium` | **Impact:** `high`
- **Source Locations:** `src/js/index.js:2780`, `src/js/index.js:310`, `src/js/index.js:2192`, `src/js/index.js:2133`, `src/js/index.js:1288`, `src/js/index.js:1430`
- **Lower-Trust Principal / Trigger:** The operator is the principal. Choosing an offered segwit tab makes the tool display a Bitcoin deposit address for an Ethereum, Ethereum Classic, Ripple, or Bitcoin Cash account while leaving that coin's private key in the row.
- **Conditions:** user_interaction: The operator selects a coin whose encoder assigns an address before the segwit block and then opens the BIP49, BIP84, or BIP141 tab. The default BIP44 tab keeps the coin address. system_configuration: The active bitcoinjs network is libs.bitcoin.networks.bitcoin, the default and the network assigned by the affected coins, or another network object that defines p2wpkh or p2wpkhInP2sh. Bitcoin Cash and Simple Ledger do not replace the current network. data_state: A mnemonic accepted by the phrase check, or another seed or root key, is present so calcForDerivationPath builds address rows. The public phrase abandon abandon ability meets that check and is the phrase used by the repository tests.
- **Bounded Reproduction:** Derive the BIP39 seed of the phrase abandon abandon ability with PBKDF2-HMAC-SHA512, 2048 rounds, and an empty passphrase, using the bundled bitcoinjs, ethereumjs-util, bchaddrjs, and ripple alphabet code. On libs.bitcoin.networks.bitcoin at m/44'/60'/0'/0/0, confirm the Ethereum address is 0xe5815d5902Ad612d49283DEdEc02100Bd44C2772 and the hex private key is the tests.js vector. Switch the network to bitcoin.p2wpkh and derive m/84'/60'/0'/0/0, m/84'/61'/0'/0/0, m/84'/144'/0'/0/0, and m/84'/145'/0'/0/0. Apply the coin encoder first, then the TableRow p2wpkh fromOutputScript assignment. On bitcoin.p2wpkhInP2sh, derive m/49'/60'/0'/0/0 and apply the Ethereum encoder followed by the nested P2SH fromOutputScript assignment. (Payloads: `abandon abandon ability`, `m/84'/60'/0'/0/0`, `m/84'/61'/0'/0/0`, `m/84'/144'/0'/0/0`, `m/84'/145'/0'/0/0`, `m/49'/60'/0'/0/0`, `PBKDF2-HMAC-SHA512 2048 rounds, empty passphrase`)
- **Observed Result:** The BIP44 Ethereum address and private key match tests.js, and the BIP44 Bitcoin Cash cashaddr is bitcoincash:qzlquk7w4hkudxypl4fgv8x279r754dkvur7jpcsps. On BIP84 the displayed addresses are bc1q0pmcxkhf0y0qrrqsctc0kdvfcjcmjzpunnazpf, bc1qp82x5v6yyu20qklfatqc0z6m0yc05qtsanez0m, bc1qq4c8a2wtdyxxyantsh6fuy7dhufhhazyjhwwg5, and bc1qwqjlydfhjrytafxlygy8yh34pl8qkqyk56aydf. The coin addresses replaced by those strings are 0xb8b1a2fDb317e3f0aF7F814418101E1a158BB057, 0x9428ddEB6675925aB2E695F86Fc0eab761d51058, rVm9NYaSHC1M24npbjqzh9r9Th9Px4uxp, and bitcoincash:qpcztu34x7gv304ymu3qsuj7x58uuzcqjcq6ylyp8y. The Ethereum and Ethereum Classic private keys remain 0x hex and the Ripple and Bitcoin Cash private keys remain their coin encodings. On BIP49 the Ethereum address 0x6Bc0C1d7b88697eD99468bb0cbc6E73855a7D477 is replaced by 3Jyu289JLbamBpzChCnTNiKnCSgoJ1w43y. networkHasSegwit stays true for both the Bitcoin network and its p2wpkh child.
- **Impact & Priority Rationale:** The receive address shown for Ethereum, Ethereum Classic, Ripple, and Bitcoin Cash is a Bitcoin native-segwit or nested-segwit address. A payment of the selected asset cannot arrive there, and a Bitcoin payment to the bc1 address is on the selected coin's derivation path rather than the Bitcoin account path. BIP49 and BIP84 are normal tabs and are shown as available, because networkHasSegwit() is true for every coin sitting on the Bitcoin network object. The operator still has to leave the default BIP44 tab, which keeps the coin address.
- **Smallest Source Fix:** Make networkHasSegwit return false when the selected coin sets segwitAvailable to false or uses a non-Bitcoin account encoding. calcForDerivationPath then shows the segwit tabs as unavailable and returns before TableRow, so the generic fromOutputScript write does not replace the coin address. The flag check alone does not cover Ethereum, Ripple, or Bitcoin Cash, because those entries do not set segwitAvailable.

Smallest fix in `src/js/index.js`:

```javascript
function networkHasSegwit() {
    var coin = networks[DOM.network.val()];
    if (!coin || coin.segwitAvailable === false || coinUsesCustomAccountEncoding(coin)) {
        return false;
    }
    var n = network;
    if ("baseNetwork" in network) {
        n = libs.bitcoin.networks[network.baseNetwork];
    }
    if (p2wpkhSelected()) return "p2wpkh" in n;
    if (p2wpkhInP2shSelected()) return "p2wpkhInP2sh" in n;
    return "p2wpkh" in n && "p2wpkhInP2sh" in n;
}
function coinUsesCustomAccountEncoding(coin) {
    var name = coin.name;
    return networkIsEthereum() || networkIsRsk() ||
        name == "TRX - Tron" || name == "HNS - Handshake" ||
        name == "XLM - Stellar" || name == "NANO - Nano" ||
        name == "NAS - Nebulas" || name == "XRP - Ripple" ||
        name == "SWTC - Jingtum" || name == "CSC - CasinoCoin" ||
        name == "BCH - Bitcoin Cash" || name == "SLP - Simple Ledger Protocol" ||
        name == "ZBC - ZooBlockchain" || name == "EOS - EOSIO" ||
        name == "FIO - Foundation for Interwallet Operability" ||
        name == "ATOM - Cosmos Hub" || name == "RUNE - THORChain" ||
        name == "XWC - Whitecoin" || name == "LUNA - Terra" ||
        name == "IOV - Starname" || isELA();
}
```

#### 4. [HIGH] VM setup script executes remote installers with no digest check

- **Fingerprint:** `dev_env_setup.sh:unverified-remote-exec` | **Confidence:** `high` | **Likelihood:** `medium` | **Impact:** `high`
- **Source Locations:** `dev_env_setup.sh:35`
- **Lower-Trust Principal / Trigger:** A publisher who can change the bytes fetched for a URL or floating package name written in dev_env_setup.sh. This repository does not check those bytes against a stored digest.
- **Conditions:** user_interaction: The operator runs dev_env_setup.sh and types virtualmachine. No other file in this repository references the script. third_party_dependency: A publisher who can change the Google key URL, the Chrome stable apt package, the nvm ref v0.36.0, the node alias, the npm names jasmine or selenium-webdriver, or the geckodriver or chromedriver URLs can change the bytes those commands fetch. This repository stores no digest of those bytes. network_routing: DNS and TLS to those hosts succeed. The local check did not contact them. system_configuration: The operator starts the script from the repository root, as its header instructs, and later runs tests or python compile.py in that tree. compile.py reads local files and does not fetch these URLs. release_process.md does not call dev_env_setup.sh.
- **Bounded Reproduction:** Read dev_env_setup.sh lines 27 through 52 and note each curl, wget, nvm, apt-get, and npm command. Confirm the file contains no sha256sum, gpg, integrity argument, set -e, or pipefail. With networking disabled, pipe the dummy body echo UNVERIFIED_BODY_RAN to bash and observe that marker on stdout. Do not execute dev_env_setup.sh and do not fetch the remote URLs. (Payloads: `echo UNVERIFIED_BODY_RAN`, `https://dl-ssl.google.com/linux/linux_signing_key.pub`, `https://raw.githubusercontent.com/nvm-sh/nvm/v0.36.0/install.sh`, `https://github.com/mozilla/geckodriver/releases/download/v0.29.0/geckodriver-v0.29.0-linux64.tar.gz`, `https://chromedriver.storage.googleapis.com/88.0.4324.96/chromedriver_linux64.zip`, `google-chrome-stable`, `node`, `jasmine`, `selenium-webdriver`)
- **Observed Result:** The read-only scan of dev_env_setup.sh recorded integrity_token_present false, set_e false, and pipefail false. The only cd is line 44, after the bash pipeline at line 35. Piping echo UNVERIFIED_BODY_RAN to bash printed UNVERIFIED_BODY_RAN and exited 0. The real script was not executed and the remote URLs were not fetched. release_process.md, readme.md, and compile.py do not mention dev_env_setup.sh, and compile.py contains no URL.
- **Impact & Priority Rationale:** bash executes the downloaded nvm installer as the operator. sudo apt-key add installs the fetched Google key as root, and the following sudo apt-get installs unversioned google-chrome-stable as root. A substituted nvm installer runs with the operator's privileges in the starting directory. This check did not modify source files, and no release step invokes the setup script. The operator must run this script and type virtualmachine, and release_process.md does not call it, so this is not an unattended release job. The script still installs floating targets (google-chrome-stable, the node alias, and unversioned jasmine and selenium-webdriver) and checks no digest for the nvm ref or the driver archives, so a publisher of those targets can change the fetched bytes without editing this repository.
- **Smallest Source Fix:** Save each installer, key, and driver to a file and require a 64-hex sha256 before apt-key add, bash, tar, or unzip, so an unreviewed placeholder stops the script. Keep the Chrome apt source and apt-get update at lines 30-31, then install the exact Chrome version. After the checked nvm installer, load nvm.sh and bash_completion the way lines 38-40 do, without nounset, then install the exact Node version. NODE_VERSION must be a release whose npm can install tests/package-lock.json (lockfileVersion 2). From tests/, run npm ci so the lockfile integrity hashes for jasmine 3.9.0 and selenium-webdriver 3.6.0 are applied, and link that jasmine binary into $HOME/.bin, which line 20 already places on PATH.

Smallest fix in `dev_env_setup.sh`:

```bash
set -eo pipefail

verify_sha256() {
  expected=$1
  file=$2
  if ! printf '%s' "$expected" | grep -Eq '^[0-9a-fA-F]{64}$'; then
    echo "refusing unreviewed digest for $file" >&2
    exit 1
  fi
  if ! printf '%s  %s\n' "$expected" "$file" | sha256sum -c -; then
    echo "digest mismatch for $file" >&2
    exit 1
  fi
}

GOOGLE_KEY_SHA256="REPLACE_WITH_REVIEWED_64_HEX_DIGEST"
curl -fsSL -o "$HOME/google-linux-signing-key.pub" "https://dl-ssl.google.com/linux/linux_signing_key.pub"
verify_sha256 "$GOOGLE_KEY_SHA256" "$HOME/google-linux-signing-key.pub"
sudo apt-key add "$HOME/google-linux-signing-key.pub"
sudo sh -c "echo \"deb https://dl.google.com/linux/chrome/deb/ stable main\" >> /etc/apt/sources.list.d/google-chrome.list"
sudo apt-get -y update
CHROME_VERSION="REPLACE_WITH_EXACT_CHROME_VERSION"
sudo apt-get -y install "google-chrome-stable=${CHROME_VERSION}"

NVM_SHA256="REPLACE_WITH_REVIEWED_64_HEX_DIGEST"
curl -fsSL -o "$HOME/nvm-install.sh" "https://raw.githubusercontent.com/nvm-sh/nvm/v0.36.0/install.sh"
verify_sha256 "$NVM_SHA256" "$HOME/nvm-install.sh"
bash "$HOME/nvm-install.sh"
export NVM_DIR="$HOME/.nvm"
if [ ! -s "$NVM_DIR/nvm.sh" ]; then
  echo "nvm.sh missing after install" >&2
  exit 1
fi
set +e
. "$NVM_DIR/nvm.sh"
nvm_rc=$?
set -eo pipefail
if [ "$nvm_rc" -ne 0 ] || ! command -v nvm >/dev/null 2>&1; then
  echo "nvm failed to load" >&2
  exit 1
fi
if [ -s "$NVM_DIR/bash_completion" ]; then
  set +e
  . "$NVM_DIR/bash_completion"
  set -eo pipefail
fi
NODE_VERSION="REPLACE_WITH_EXACT_NODE_VERSION"
nvm install "$NODE_VERSION"

cd tests
npm ci
mkdir -p "$HOME/.bin"
test -e node_modules/.bin/jasmine
ln -sfn "$PWD/node_modules/.bin/jasmine" "$HOME/.bin/jasmine"

GECKO_SHA256="REPLACE_WITH_REVIEWED_64_HEX_DIGEST"
wget -O "$HOME/geckodriver.tar.gz" "https://github.com/mozilla/geckodriver/releases/download/v0.29.0/geckodriver-v0.29.0-linux64.tar.gz"
verify_sha256 "$GECKO_SHA256" "$HOME/geckodriver.tar.gz"
mkdir -p "$HOME/.bin"
tar -xf "$HOME/geckodriver.tar.gz" -C "$HOME/.bin"

CHROMEDRIVER_SHA256="REPLACE_WITH_REVIEWED_64_HEX_DIGEST"
wget -O "$HOME/chromedriver.zip" "https://chromedriver.storage.googleapis.com/88.0.4324.96/chromedriver_linux64.zip"
verify_sha256 "$CHROMEDRIVER_SHA256" "$HOME/chromedriver.zip"
unzip -o "$HOME/chromedriver.zip" -d "$HOME/.bin"
```

#### 5. [HIGH] BIP85 index and byte length accept a numeric prefix and derive a different child

- **Fingerprint:** `src/js/index.js:calcBip85:parseInt-prefix` | **Confidence:** `high` | **Likelihood:** `medium` | **Impact:** `high`
- **Source Locations:** `src/index.html:379`, `src/js/index.js:175`, `src/js/index.js:550`, `src/js/index.js:556`, `src/js/index.js:568`
- **Lower-Trust Principal / Trigger:** The operator reads the BIP85 output as the child for the exact index string still sitting in the index box.
- **Conditions:** user_interaction: The operator turns on BIP85 and types an index or byte length that has a numeric prefix plus extra characters, such as 0x10, 1.5, 1e2, or 32abc. data_state: A BIP32 root private key is present in the root-key field so calcBip85 can build a master node.
- **Bounded Reproduction:** Enter the official BIP85 test mnemonic and enable BIP85 with English and 12 words. Set the index to 0 and read the child mnemonic. Change the index to 0x10 and read the child again. Change the index to 1.5 and compare it with index 1. Change the index to 1e2 and compare it with index 1 and index 100. Switch the application to hex, set bytes to 32abc, and compare the entropy with bytes 32. (Payloads: `install scatter logic circle pencil average fall shoe quantum disease suspect usage`, `0`, `0x10`, `1.5`, `1e2`, `32abc`)
- **Observed Result:** Index 0 produced girl mad pet galaxy egg matter matrix prison refuse sense ordinary nose, matching a direct BIP85 index-0 derivation. Index 0x10 stayed 0x10, parsed to 0, and produced that same mnemonic; it did not match a direct index-16 derivation. Index 1.5 stayed 1.5, parsed to 1, and produced mystery car occur shallow stable order number feature else best trigger curious. Index 1e2 stayed 1e2, parsed to 1, and matched index 1 rather than index 100. Bytes 32abc stayed 32abc, parsed to 32, and matched the 64-hex-character entropy of a 32-byte derivation. Blank and negative indexes raised BIP85: BIP39 invalid index and cleared the child field.
- **Impact & Priority Rationale:** The displayed child mnemonic or entropy belongs to the truncated integer while the field still shows the original string. 0x10 selects the official index-0 child, so funds can be placed in that primary child while the operator records an index that does not regenerate it. The index and byte-length boxes are unrestricted text on a page whose other secret fields are hexadecimal, and calcBip85 runs on every input event. A value such as 0x10 or 1.5 is accepted with no error.
- **Smallest Source Fix:** Accept only a canonical decimal integer. Bind the BIP85 index to 0..2147483647 and, in the hex branch, the byte length to 16..64. Write that integer back to the field before deriving so the displayed field is the value that was derived. Keep the existing catch, which clears the BIP85 output when parsing throws.

Smallest fix in `src/js/index.js`:

```javascript
function parseWholeDecimal(raw, min, max, label) {
    var text = String(raw).trim();
    if (!/^(0|[1-9][0-9]*)$/.test(text)) {
        throw new Error(label + " must be a whole decimal number");
    }
    var value = Number(text);
    if (value < min || value > max) {
        throw new Error(label + " out of range");
    }
    return value;
}
const index = parseWholeDecimal(DOM.bip85index.val(), 0, 2147483647, "BIP85 index");
DOM.bip85index.val(String(index));
// hex branch only, in place of parseInt(DOM.bip85bytes.val(), 10):
const bytes = parseWholeDecimal(DOM.bip85bytes.val(), 16, 64, "BIP85 bytes");
DOM.bip85bytes.val(String(bytes));
```

#### 6. [MEDIUM] NFC Korean mnemonics are rejected against the English wordlist

- **Fingerprint:** `bip39.mnemonic.membership-before-nfkd` | **Confidence:** `high` | **Likelihood:** `medium` | **Impact:** `medium`
- **Source Locations:** `src/index.html:241`, `src/js/index.js:1731`, `src/js/index.js:1760`, `src/js/index.js:846`, `src/js/index.js:856`
- **Lower-Trust Principal / Trigger:** The operator pastes a valid Korean recovery phrase in the form produced by a normal input method and expects the BIP39 seed. The page rejects the phrase and suggests an English word.
- **Conditions:** user_interaction: The operator supplies a valid Korean BIP39 mnemonic in NFC. The tool's own generator writes NFKD jamo and that form is accepted. data_state: Every stored Korean word differs from its NFC form, so the raw phrase matches zero words in every list. French (366), Spanish (334), and Japanese (644) stored words differ under NFC; thirty NFC phrases in each of those languages were still detected as that language and accepted.
- **Bounded Reproduction:** Build the Korean mnemonic for 16 bytes of 0x5A with the Korean wordlist and the BIP39 checksum, then NFC-normalize that sentence. Pass the NFC sentence to findPhraseErrors while the phrase field still holds the NFC sentence, and record the detected language. NFKD-normalize the same sentence, run findPhraseErrors again, and compare Mnemonic.toSeed of the NFC sentence at 2048 iterations with PBKDF2-HMAC-SHA512 of the NFKD sentence. (Payloads: `5a5a5a5a5a5a5a5a5a5a5a5a5a5a5a5a`)
- **Observed Result:** The NFC sentence was detected as english and findPhraseErrors returned "비닐 not in wordlist, did you mean able?". The NFKD sentence was detected as korean and accepted. toSeed of the NFC sentence matched the 2048-iteration BIP39 seed of the NFKD sentence, including Node crypto.pbkdf2Sync SHA-512 and 2048 HMAC-SHA512 calls. The same english detection and rejection happened for all 30 distinct 16-byte NFC Korean mnemonics. The unmatched NFKD word was passed to console.log. location.hash #korean left the detection as english.
- **Impact & Priority Rationale:** Derivation stops with an error, so the page does not show a wrong address. The operator cannot recover that valid mnemonic here. For the 0x5A fixture the error suggests the English word able in place of a real Korean word, and that word's NFKD form is written to the console. The 0x5A fixture and all 30 distinct 16-byte NFC Korean mnemonics were rejected, and all 2048 stored Korean words differ from their composed NFC syllables. Phrases generated by this tool remain NFKD and are accepted. Sampled NFC French, Spanish, and Japanese phrases were accepted.
- **Smallest Source Fix:** NFKD-normalize the phrase at the start of getLanguageFromPhrase, before splitting and scoring. If the best score is still zero, return an empty language so getLanguage can apply the URL hash or the explicit English default instead of a zero-score tie, and warn on multiple languages only when that score is positive. convertPhraseToNewLanguage must return the original phrase when the detected language or the URL language is missing, and must index the NFKD form: an empty key makes WORDLISTS[language] undefined and throws, and raw NFC syllables are absent from the Korean list. showWordIndexes must NFKD-normalize before indexOf, because phraseChanged calls it after a now-accepted NFC Korean phrase and would otherwise record -1 for every word. Remove the console.log of the unmatched token.

Smallest fix in `src/js/index.js`:

```javascript
function getLanguageFromPhrase(phrase) {
    var language = "";
    if (!phrase) {
        phrase = DOM.phrase.val();
    }
    if (phrase && phrase.normalize) {
        phrase = phrase.normalize("NFKD");
    }
    if (phrase.length > 0) {
        var words = phraseToWordArray(phrase);
        var languageMatches = {};
        for (var l in WORDLISTS) {
            languageMatches[l] = 0;
            for (var i = 0; i < words.length; i++) {
                if (WORDLISTS[l].indexOf(words[i]) > -1) languageMatches[l]++;
            }
        }
        var mostMatches = 0;
        var mostMatchedLanguages = [];
        for (var name in languageMatches) {
            if (languageMatches[name] > mostMatches) {
                mostMatches = languageMatches[name];
                mostMatchedLanguages = [name];
            } else if (languageMatches[name] === mostMatches) {
                mostMatchedLanguages.push(name);
            }
        }
        if (mostMatches > 0) {
            language = mostMatchedLanguages[0];
            if (mostMatchedLanguages.length > 1) {
                console.warn("Multiple possible languages");
                console.warn(mostMatchedLanguages);
            }
        }
    }
    return language;
}
```

Smallest fix in `src/js/index.js`:

```javascript
            if (WORDLISTS[language].indexOf(word) == -1) {
                var nearestWord = findNearestWord(word);
                return word + " not in wordlist, did you mean " + nearestWord + "?";
            }
```

Smallest fix in `src/js/index.js`:

```javascript
function convertPhraseToNewLanguage() {
    var oldLanguage = getLanguageFromPhrase();
    var newLanguage = getLanguageFromUrl();
    var oldPhrase = DOM.phrase.val();
    if (!oldLanguage || !WORDLISTS[oldLanguage] || !newLanguage || !WORDLISTS[newLanguage]) {
        return oldPhrase;
    }
    var comparable = oldPhrase;
    if (comparable && comparable.normalize) {
        comparable = comparable.normalize("NFKD");
    }
    var oldWords = phraseToWordArray(comparable);
    var newWords = [];
    for (var i = 0; i < oldWords.length; i++) {
        var index = WORDLISTS[oldLanguage].indexOf(oldWords[i]);
        if (index < 0) {
            return oldPhrase;
        }
        newWords.push(WORDLISTS[newLanguage][index]);
    }
    var newPhrase = wordArrayToPhrase(newWords);
    return newPhrase;
}
```

Smallest fix in `src/js/index.js`:

```javascript
function showWordIndexes() {
    var phrase = DOM.phrase.val();
    if (phrase && phrase.normalize) {
        phrase = phrase.normalize("NFKD");
    }
    var words = phraseToWordArray(phrase);
    var wordIndexes = [];
    var language = getLanguage();
    for (var i = 0; i < words.length; i++) {
        var wordIndex = WORDLISTS[language].indexOf(words[i]);
        wordIndexes.push(wordIndex);
    }
    DOM.entropyWordIndexes.text(wordIndexes.join(", "));
}
```

#### 7. [MEDIUM] Ripple, Jingtum, and CasinoCoin private-key converters slice BIP38 ciphertext into a different scalar

- **Fingerprint:** `coin-encoder/base58-priv-slice-non-wif` | **Confidence:** `high` | **Likelihood:** `low` | **Impact:** `high`
- **Source Locations:** `src/index.html:844`, `src/js/index.js:1220`, `src/js/index.js:1249`, `src/js/index.js:1270`, `src/js/index.js:1371`, `src/js/ripple-util.js:8`
- **Lower-Trust Principal / Trigger:** The operator turns on BIP38, chooses Ripple, and saves the address table or CSV as the encrypted backup of the derived account.
- **Conditions:** user_interaction: The operator selects XRP, SWTC, or CSC and enables the BIP38 private-key checkbox, or derives from an extended public key so the private-key field is NA. data_state: BIP38 encryption has replaced the WIF with a 6P base58 string before the coin converter runs. With BIP38 off, the generated WIF still converts to the real scalar.
- **Bounded Reproduction:** Derive m/44'/144'/0'/0/0 from the BIP39 seed of the XRP test phrase and confirm convertRipplePriv of its WIF equals the test scalar. Build the uncompressed ECPair, BIP38-encrypt the scalar with password dummy-password and the compressed flag false, then pass the ciphertext to convertRipplePriv. Compare the sliced hex with the real scalar and with the ciphertext, and compare the ripple encoding of the uncompressed address with the compressed test address. (Payloads: `ill clump only blind unit burden thing track silver cloth review awake useful craft whale all satisfy else trophy sunset walk vanish hope valve`, `dummy-password`, `XRP - Ripple`)
- **Observed Result:** The WIF path matched address rLTFnqbmCVPGx6VfaygdtuKWJgcN4v1zRS and scalar a869f16215c3cd7b6c5f448344bc8688cba70b734bbe189b2c48098a2c15dd53. The WIF decoded to 38 bytes and its checksum was valid. libs.bip38.encrypt of the uncompressed scalar with password dummy-password and compressed false returned 6PRNgWUP5G2MrcJ1QeuW1UwuUqyeCZw6skD8t6CMNh5BcsXPCPv4JhaWcq, 58 characters with prefix 6P and 43 decoded bytes. convertRipplePriv returned 42c05ff1644b544f2cf88fe87f39775c2f8275b21cfb666dcf6543b2979345cd. convertJingtumPriv and convertCasinoCoinPriv returned that same hex. The uncompressed address was rn91sgegnudcdgv42kEdF8noVpy9KmYYBA and the compressed address remained rLTFnqbmCVPGx6VfaygdtuKWJgcN4v1zRS. An uncompressed ECPair of the sliced hex encoded to rBrBD6b98azMPUxSR1Ni1hWR9thA3zehSd. convertRipplePriv, convertJingtumPriv, and convertCasinoCoinPriv of NA each returned cb. SWTC m/44'/315'/0'/0/0 and CSC m/44'/359'/0'/0/0 WIF conversions matched their test vectors. Changing the WIF last character to L2s5uTtxHbD7YSj87pSJjMgECUiuAt2b3Yv2qjAYmMtC4zCwga2k still returned the original scalar, and that string failed the base58 checksum.
- **Impact & Priority Rationale:** The private-key cell and CSV contain the 64-hex slice 42c05ff1644b544f2cf88fe87f39775c2f8275b21cfb666dcf6543b2979345cd, while the address cell contains rn91sgegnudcdgv42kEdF8noVpy9KmYYBA, the uncompressed address of scalar a869f16215c3cd7b6c5f448344bc8688cba70b734bbe189b2c48098a2c15dd53. The 6P ciphertext requested by the checkbox is replaced before export, and the sliced value encodes to rBrBD6b98azMPUxSR1Ni1hWR9thA3zehSd. The use-bip38 checkbox is unchecked by default. The failure requires that checkbox together with XRP, SWTC, or CSC. The ordinary WIF path matches the published vectors.
- **Smallest Source Fix:** When the row has a private key and BIP38 is off, format the XRP, SWTC, and CSC private key with keyPair.d.toBuffer(32).toString('hex') and do not call the base58 slice. When BIP38 is on, leave the 6P ciphertext in place; when the key is neutered, leave NA in place. The address conversion stays. The existing WIF vectors remain the published 64-hex scalars, and a BIP38 row keeps the 6P string beside the uncompressed address of that same key.

Smallest fix in `src/js/index.js`:

```javascript
if (networks[DOM.network.val()].name == "XRP - Ripple") {
    if (hasPrivkey && !useBip38) {
        privkey = keyPair.d.toBuffer(32).toString("hex");
    }
    address = convertRippleAdrr(address);
}
if (networks[DOM.network.val()].name == "SWTC - Jingtum") {
    if (hasPrivkey && !useBip38) {
        privkey = keyPair.d.toBuffer(32).toString("hex");
    }
    address = convertJingtumAdrr(address);
}
if (networks[DOM.network.val()].name == "CSC - CasinoCoin") {
    if (hasPrivkey && !useBip38) {
        privkey = keyPair.d.toBuffer(32).toString("hex");
    }
    address = convertCasinoCoinAdrr(address);
}
```

#### 8. [MEDIUM] BCH, SLP, Handshake, and Tron keep the previously selected network

- **Fingerprint:** `coin-encoder/unbound-network-version` | **Confidence:** `high` | **Likelihood:** `medium` | **Impact:** `medium`
- **Source Locations:** `src/js/index.js:210`, `src/js/index.js:2365`, `src/js/index.js:2187`, `src/js/index.js:453`
- **Lower-Trust Principal / Trigger:** The operator selects a new coin and reads the receive address, WIF, and root key shown for that coin. The version bytes from the previous selection are the ones used to encode those values.
- **Conditions:** user_interaction: The operator selects Litecoin or Dogecoin, then selects Bitcoin Cash, Simple Ledger Protocol, Handshake, or Tron, with the BIP44 tab left active. data_state: A seed is present, so networkChanged calls seedChanged and re-encodes the root key with the leftover network. Bitcoin Cash legacy mode shows that network's address and WIF. The default cashaddr mode, BitPay, and Simple Ledger Protocol conversion throw before the address row is added.
- **Bounded Reproduction:** Load the bundled bitcoinjs networks from src/js/bip39-libs.js and src/js/bitcoinjs-extensions.js. Derive the public test seed at m/44'/145'/0'/0/0 once with libs.bitcoin.networks.bitcoin and once with libs.bitcoin.networks.litecoin, the network stored by the Litecoin onSelect and left in place by the Bitcoin Cash onSelect. Encode getAddress, toWIF, and the root toBase58 for both networks. Pass each legacy address to bchaddr.toCashAddress, bchaddr.toBitpayAddress, and bchaddrSlp.toSlpAddress. Build the Handshake address with KeyRing.fromPublic and the Tron address with base58check version 0x41. Derive the seed for the mnemonic abandon abandon ability at 2048 PBKDF2 rounds and repeat the address, WIF, root prefix, and conversion checks with libs.bitcoin.networks.dogecoin and libs.bitcoin.networks.bitcoin. (Payloads: `5eb00bbddcf069084889a8ab9155568165f5c453ccb85e70811aaed6f6da5fc19a5ac40b389cd370d086206dec8aa6c43daea6690f20ad3d8d48b2d2ce9e38e4`, `m/44'/145'/0'/0/0`, `abandon abandon ability`, `LTC - Litecoin`, `DOGE - Dogecoin`, `BCH - Bitcoin Cash`, `legacy`)
- **Observed Result:** The public test seed at m/44'/145'/0'/0/0 encodes under Bitcoin as address 1mW6fDEMjKrDHvLvoEsaeLxSCzZBf3Bfg, WIF prefix Kx, root prefix xprv, and cashaddr bitcoincash:qqyx49mu0kkn9ftfj6hje6g2wfer34yfnq5tahq3q6. Under the Litecoin network it encodes as address LKzTMsX4SPZuU6cW6wEArfQieRMqNfjdzH, WIF T4RWMnYpx6edMW3gf3B2Mmb4thGmFLx47VzcRvMZ1iwjKqieLeF1, and root prefix Ltpv. toCashAddress, toBitpayAddress, and toSlpAddress throw Received an invalid Bitcoin Cash address as input. Handshake address hs1qykxx73mpzz84n2l2dc943mf3vr0cur7p4yhr8m is the same under both networks, while the WIF changes. Tron address TAWBwqYrBuzyryZ4yLjXW94p2VQHzFRtNj and hex private key 28e9c4f61f735a059af93e0d9aca0b640126c827975841ad83723ccef295e659 are the same under both networks, while the root prefix changes from xprv to Ltpv. For the mnemonic abandon abandon ability, Bitcoin parameters produce legacy address 1JKvb6wKtsjNoCRxpZ4DGrbniML7z5U16A, WIF KxbCheZjSzF48zyka4QK1ToSYmz3REZiePU6FPc99qqFs8WuHyVY, and cashaddr bitcoincash:qzlquk7w4hkudxypl4fgv8x279r754dkvur7jpcsps. Dogecoin parameters produce legacy address DNU28MsyCHdfLCcZZ93mpcmPbV4RPkQ6C8, WIF QPz7rVNihbjBNXNoALF6tge41p1cTnhXXeA131zytCScK4VU5pZf, and root prefix dgpv, with address version 30 and WIF version 158. The same three conversions throw.
- **Impact & Priority Rationale:** Legacy Bitcoin Cash and Simple Ledger Protocol show the previous coin's address and WIF, and the root extended key uses that coin's prefix on every path. The default cashaddr, BitPay, and SLP conversions reject the stale version byte, so those address rows are omitted. Handshake keeps a handshake address beside the previous coin's WIF. Tron rebuilds its account address and hex private key, leaving the extended-key prefix stale. The payload under those version bytes is the operator's own derived key. Switching coins in the dropdown is a normal use of this page. The mismatch appears when the previous coin's version bytes differ from Bitcoin. The initial network is Bitcoin, so choosing Bitcoin Cash, Simple Ledger Protocol, Handshake, or Tron first keeps Bitcoin version bytes, which is the case covered by the existing Bitcoin Cash tests.
- **Smallest Source Fix:** Assign libs.bitcoin.networks.bitcoin in the Bitcoin Cash, Simple Ledger Protocol, Handshake, and Tron onSelect handlers before setHdCoin and address formatting. Keep the existing cashaddr, BitPay, SLP, Handshake, and Tron conversions on that network.

Smallest fix in `src/js/index.js`:

```javascript
{
            name: "BCH - Bitcoin Cash",
            onSelect: function() {
                network = libs.bitcoin.networks.bitcoin;
                DOM.bitcoinCashAddressTypeContainer.removeClass("hidden");
                setHdCoin(145);
            },
        },
        {
            name: "SLP - Simple Ledger Protocol",
            onSelect: function() {
                network = libs.bitcoin.networks.bitcoin;
                DOM.bitcoinCashAddressTypeContainer.removeClass("hidden");
                setHdCoin(245);
            },
        },
        {
            name: "HNS - Handshake",
            onSelect: function() {
                network = libs.bitcoin.networks.bitcoin;
                setHdCoin(5353);
            },
        },
        {
            name: "TRX - Tron",
            onSelect: function() {
                network = libs.bitcoin.networks.bitcoin;
                setHdCoin(195);
            },
        },
```

#### 9. [MEDIUM] Release signature does not bind bip39-standalone.html

- **Fingerprint:** `release_process.md:signature-omits-standalone-artifact` | **Confidence:** `high` | **Likelihood:** `low` | **Impact:** `high`
- **Source Locations:** `release_process.md:19`, `release_process.md:7`, `compile.py:45`, `.gitignore:2`, `tests/spec/tests.js:44`, `release_process.md:12`, `release_process.md:21`, `release_process.md:22`, `readme.md:14`
- **Lower-Trust Principal / Trigger:** A publisher who can supply the html file at the attach step or the hosted-copy step, and who cannot produce a signature from the maintainer gpg key.
- **Conditions:** authorization_role: The party who attaches bip39-standalone.html or copies it to a hosted location is not required by the procedure to hold the gpg key that signed the notes. data_state: gpg --clearsign receives the notes file. The procedure does not pass the standalone digest or the html path into that command, and it does not require the digest to be written into the notes. user_interaction: A consumer follows readme.md, downloads the html from the release or a hosted copy, and opens it with a mnemonic. system_configuration: Publication follows release_process.md: manual GitHub release assets, a releaser sha256 comparison of the GitHub copy against an unsigned expected value, and an optional hosted copy.
- **Bounded Reproduction:** Write dummy release notes that do not mention bip39-standalone.html and do not contain a digest. Run gpg --clearsign on those notes and write signature.txt.asc. The signed input is only the notes file, the same operand role as /tmp/signature.txt on release_process.md line 12. Hash two different dummy artifact bodies, bip39-standalone-fixture-A and bip39-standalone-fixture-B. Run gpg --verify signature.txt.asc, matching release_process.md line 21, without passing either artifact body. (Payloads: `bip39-standalone-fixture-A`, `bip39-standalone-fixture-B`, `gpg --clearsign /tmp/signature.txt`, `gpg --verify signature.txt.asc`)
- **Observed Result:** gpg --verify signature.txt.asc exited 0 and reported a good signature from verifier-12-fixture. GnuPG printed: WARNING: not a detached signature; file 'signature.txt' was NOT verified! sha256 of bip39-standalone-fixture-A was 04ac3a8d69b29736319d3a13daa5a71ffd42af73928bf58c2a1d3411a7eedeb8 and sha256 of bip39-standalone-fixture-B was d54fc704e4fc0b281b2c48388dcfd4f6eb5ccfbff9d9bb4f5ba6afcba63b4803. Neither digest appeared in the clearsigned text, and neither artifact path was an argument to gpg.
- **Impact & Priority Rationale:** The substituted file is the offline page in which the operator enters a mnemonic and from which private keys are derived. The documented gpg check still succeeds. Substitution still requires the ability to attach the html release asset or to perform the hosted copy. The releaser's manual sha256 comparison of the GitHub copy uses an unsigned expected value and is not the consumer check. The consumer instructions and the hosted-copy step both omit that comparison, and neither step requires the gpg key.
- **Smallest Source Fix:** Detach-sign bip39-standalone.html, put that digest in the clearsigned notes, and make the consumer check gpg --verify bip39-standalone.html.asc bip39-standalone.html. Run the suite against the generated standalone file, or record the digest of the tested document beside the standalone digest. Before any hosted copy, verify the detached signature over the bytes to be published.

Smallest fix in `release_process.md`:

```markdown
1. Run `python3 compile.py`
1. Test the generated `bip39-standalone.html`, or record the digest of the tested document beside the standalone digest
1. Put `sha256sum bip39-standalone.html` into the release notes
1. `gpg --detach-sign --armor --output bip39-standalone.html.asc bip39-standalone.html`
1. `gpg --clearsign /tmp/signature.txt` only after the digest line is present
1. Attach `bip39-standalone.html`, `bip39-standalone.html.asc`, and `signature.txt.asc`
1. `gpg --verify bip39-standalone.html.asc bip39-standalone.html`
1. Before any hosted copy, run that same verify command on the bytes to be published
```

#### 10. [MEDIUM] Elastos rows label BIP44 keys with the active BIP32 path

- **Fingerprint:** `src/js/index.js:calcAddressForELA.bip32-path-label` | **Confidence:** `high` | **Likelihood:** `low` | **Impact:** `high`
- **Source Locations:** `src/js/index.js:2719`, `src/js/index.js:1019`, `src/js/index.js:1277`, `src/js/index.js:1523`
- **Lower-Trust Principal / Trigger:** The operator selects Elastos, opens the BIP32 tab, and copies the Path column with the address. Restoring the displayed path from the same seed produces a different Elastos key.
- **Conditions:** user_interaction: The operator selects Elastos and opens the BIP32 tab, with the path left at its initial value m/0 or replaced by another BIP32 path. data_state: A seed is present. calcAddressForELA and displayBip32InfoForELA derive from that seed.
- **Bounded Reproduction:** Select Elastos and the BIP32 tab with the default path m/0. Read the address-row path text, which is the BIP32 field plus the row index. Compare that label with the BIP44 arguments passed to calcAddressForELA. (Payloads: `BIP32 path m/0`, `Elastos derivation m/44'/2305'/0'/0/0`)
- **Observed Result:** For the public BIP39 test seed of abandon x11 about with an empty passphrase, coin 2305, account 0, change 0, and index 0, the BIP32 row label is m/0/0. getDerivedPrivateKey(seed, 2305, 0, 0, 0) matches an explicit P-256 derivation of m/44'/2305'/0'/0/0 (private-key prefix 73779ab9fef6, address prefix EZSCocwg) and differs from a same-curve derivation of m/0/0 (private-key prefix 296966f124f7, address prefix Eb16kvNr). getBip32ExtendedPrivateKey for those BIP44 fields is the parent of that child, so the extended key and the address agree with each other and disagree with the path label. Coin type 0 yields the same helper key as 2305 because the library treats a zero coin as 2305; coin type 1 differs (prefix 31a0b7df8fea). Selecting Elastos writes 2305 into the readonly coin field, so the reachable mismatch is the BIP32 path label.
- **Impact & Priority Rationale:** The Path column and the CSV path are stored with the address. Replaying the displayed BIP32 path from the same seed derives a different Elastos private key and address. The private key shown in the row still matches the BIP44 child, so a saved private key spends that address, while a restore from the displayed path does not. The operator must select Elastos and leave the default BIP44 tab. On BIP44 the readonly purpose and coin fields match the helper, and the segwit tabs return before a row is built.
- **Smallest Source Fix:** When Elastos is selected outside the BIP44 tab, stop before replacing the extended key or the address row and tell the operator that Elastos derivation uses the BIP44 path. When it is selected on BIP44, set indexText to m/44'/coin'/account'/change/index after computing the address.

Smallest fix in `src/js/index.js`:

```javascript
if (isELA()) {
    if (!bip44TabSelected()) {
        showValidationError("Elastos derivation uses the BIP44 path");
        return;
    }
    var elaCoin = parseIntNoNaN(DOM.bip44coin.val(), 2305);
    var elaAccount = parseIntNoNaN(DOM.bip44account.val(), 0);
    var elaChange = parseIntNoNaN(DOM.bip44change.val(), 0);
    var elaAddress = calcAddressForELA(seed, elaCoin, elaAccount, elaChange, index);
    address = elaAddress.address;
    privkey = elaAddress.privateKey;
    pubkey = elaAddress.publicKey;
    indexText = "m/44'/" + elaCoin + "'/" + elaAccount + "'/" + elaChange + "/" + index;
}
```

Smallest fix in `src/js/index.js`:

```javascript
function displayBip32InfoForELA() {
    if (!isELA()) {
        return;
    }
    if (!bip44TabSelected()) {
        showValidationError("Elastos derivation uses the BIP44 path");
        return;
    }
    var coin = parseIntNoNaN(DOM.bip44coin.val(), 0);
    var account = parseIntNoNaN(DOM.bip44account.val(), 0);
    var change = parseIntNoNaN(DOM.bip44change.val(), 0);
    DOM.extendedPrivKey.val(libs.elastosjs.getBip32ExtendedPrivateKey(seed, coin, account, change));
    DOM.extendedPubKey.val(libs.elastosjs.getBip32ExtendedPublicKey(seed, coin, account, change));
    clearAddressesList();
    var initialAddressCount = parseInt(DOM.rowsToAdd.val());
    displayAddresses(0, initialAddressCount);
}
```

#### 11. [MEDIUM] A rejected derivation path still supplies keys when more address rows are generated

- **Fingerprint:** `src/js/index.js:calcForDerivationPath:stale-bip32ExtendedKey` | **Confidence:** `high` | **Likelihood:** `low` | **Impact:** `high`
- **Source Locations:** `src/js/index.js:165`, `src/js/index.js:591`, `src/js/index.js:593`, `src/js/index.js:1569`
- **Lower-Trust Principal / Trigger:** The operator changes the derivation path, sees a validation error, and uses the existing more-rows control with a start index to continue generating addresses.
- **Conditions:** data_state: A derivation has already succeeded, so bip32ExtendedKey points at an extended key, and the more-rows start box contains a number. An empty start box becomes NaN, derive throws Expected UInt32, got Number NaN, and no row is added. user_interaction: The operator then enters a path that findDerivationPathErrors rejects, or a path such as m/2147483648' that passes the checker and throws in deriveHardened, and clicks more rows.
- **Bounded Reproduction:** Load the BIP32 test-vector seed and derive the default path so an extended key exists. Set the more-rows start index to 0. On the BIP32 tab, replace the path with m/1/0wrong1/1 and observe the invalid-character error and an empty table. Click more rows. (Payloads: `000102030405060708090a0b0c0d0e0f`, `m/0`, `m/1/0wrong1/1`, `0`)
- **Observed Result:** The extended key remained the m/0 key, while the extended-key fields stayed blank. Row start 0 derived address 12CL4K2eVqj7hQTix7dM7CVHCkpP17Pry3, the same address as m/0/0, and the row label was m/1/0wrong1/1/0. The next row was 13Q3u97PKtyERBpXg31MLoJbQsECgJiMMw, the m/0/1 address, labeled m/1/0wrong1/1/1. Both rows carried a private key. hidePending cleared the feedback text when the last new row finished. The same stale key remained when m/2147483648' threw Expected UInt31, got Number 2147483648, and more rows then labeled that m/0/0 address as m/2147483648'/0.
- **Impact & Priority Rationale:** The new rows are spendable keys from the previous path, labeled with the rejected path, and the validation error is cleared. Funds sent to those addresses are not recoverable under the path the table shows. The wrong rows appear only after a prior successful derivation, a later rejected or throwing path, and a more-rows click whose start index parses as a number. An empty start box becomes NaN and derive throws instead, leaving the error visible and adding no address.
- **Smallest Source Fix:** Null the extended key before any return from calcForDerivationPath, keep it null when validation fails or derivation throws, and refuse showMore while the path is invalid or the extended key is absent.

Smallest fix in `src/js/index.js`:

```javascript
bip32ExtendedKey = null;
clearDerivedKeys();
clearAddressesList();
showPending();
if (segwitSelected() && !networkHasSegwit()) {
    showSegwitUnavailable();
    hidePending();
    return;
}
showSegwitAvailable();
var derivationPath = getDerivationPath();
var errorText = findDerivationPathErrors(derivationPath);
if (errorText) {
    showValidationError(errorText);
    return;
}
try {
    bip32ExtendedKey = calcBip32ExtendedKey(derivationPath);
} catch (e) {
    bip32ExtendedKey = null;
    showValidationError(e.message);
    return;
}
// showMore, before displayAddresses:
if (!bip32ExtendedKey) {
    return;
}
var pathError = findDerivationPathErrors(getDerivationPath());
if (pathError) {
    showValidationError(pathError);
    return;
}
```

#### 12. [MEDIUM] Litecoin testnet prefix checkbox switches the network to mainnet

- **Fingerprint:** `src/js/index.js:litecoinUseLtubChanged.testnet` | **Confidence:** `high` | **Likelihood:** `low` | **Impact:** `high`
- **Source Locations:** `src/js/index.js:3036`, `src/js/index.js:481`, `src/js/index.js:491`
- **Lower-Trust Principal / Trigger:** The operator believes the dropdown remains Litecoin testnet and toggles the prefix control. The next derivation is a mainnet address and mainnet extended key.
- **Conditions:** user_interaction: The operator selects Litecoin testnet and toggles the prefix checkbox in either direction. Selecting the coin alone installs litecointestnet and does not apply the checkbox. data_state: A seed is present so seedChanged can re-derive. An empty seed makes fromSeedHex throw after the network variable has already been replaced.
- **Bounded Reproduction:** Derive the public test seed at m/44'/1'/0'/0/0 with litecointestnet, then with litecoin, then with litecoinXprv. Compare the first address, pubKeyHash, and root-key prefix. (Payloads: `public BIP39 test seed 5eb00bbddcf069084889a8ab9155568165f5c453ccb85e70811aaed6f6da5fc19a5ac40b389cd370d086206dec8aa6c43daea6690f20ad3d8d48b2d2ce9e38e4`, `path m/44'/1'/0'/0/0`)
- **Observed Result:** Testnet produces mkpZhYtJu2r87Js3pDiWJDmPte2NRZ8bJV with pubKeyHash 111 and root prefix tprv. Both checkbox assignments produce LQXZfi7AAfevb15bGnjRkKcqErnwc4SVq5 with pubKeyHash 48. The checked network uses BIP32 public version 27108450 and root prefix Ltpv. The cleared network uses BIP32 public version 76067358 and root prefix xprv. The child public key is identical on all three networks, and neither mainnet network remains testnet.
- **Impact & Priority Rationale:** The page still says Litecoin testnet while the address uses mainnet pubKeyHash 0x30 and the root key is an Ltpv or xprv. The same child key is encoded as a mainnet address and mainnet extended key, so it can be handled as disposable testnet material. The operator must select Litecoin testnet and then toggle a checkbox that is presented as a prefix option. Selecting the coin alone leaves litecointestnet in place.
- **Smallest Source Fix:** If the selected coin is Litecoin testnet, assign litecointestnet and do not apply litecoin or litecoinXprv. Apply those mainnet objects only when the selected coin is Litecoin. Then call adjustNetworkForSegwit so a BIP49 or BIP84 tab keeps the segwit parameters and bech32 prefix of that base network. Re-derive with seedChanged. Do not call rootKeyChanged: it checks the displayed key's existing version bytes against the new network and rejects the key.

Smallest fix in `src/js/index.js`:

```javascript
function litecoinUseLtubChanged() {
    litecoinUseLtub = DOM.litecoinUseLtub.prop("checked");
    var name = networks[DOM.network.val()].name;
    if (name == "LTCt - Litecoin Testnet") {
        network = libs.bitcoin.networks.litecointestnet;
    }
    else if (litecoinUseLtub) {
        network = libs.bitcoin.networks.litecoin;
    }
    else {
        network = libs.bitcoin.networks.litecoinXprv;
    }
    adjustNetworkForSegwit();
    // Can't use rootKeyChanged because validation will fail as we changed
    // the network but the version bytes stayed as previously.
    seedChanged();
}
```

#### 13. [LOW] Entropy with no usable symbols leaves the previous mnemonic on screen

- **Fingerprint:** `bip39.entropy.filtered-empty-keeps-prior-mnemonic` | **Confidence:** `high` | **Likelihood:** `medium` | **Impact:** `medium`
- **Source Locations:** `src/js/index.js:151`, `src/js/index.js:349`, `src/js/index.js:383`, `src/js/entropy.js:204`, `src/js/index.js:1887`, `src/js/index.js:395`
- **Lower-Trust Principal / Trigger:** The operator can record the entropy now in the box as the backup for the address still on screen. That string regenerates nothing, while the previous mnemonic and derived addresses remain and no error is shown.
- **Conditions:** user_interaction: Show entropy details is on, a mnemonic has already been derived, and the operator replaces the entropy with a non-blank string that has no symbols in the active alphabet. data_state: The phrase and derived address list are already filled. The new textarea value trims to a non-empty string, and Entropy.fromString returns no events.
- **Bounded Reproduction:** Enable Show entropy details and enter 0123456789abcdef0123456789abcdef. Wait until a mnemonic and addresses are shown. Replace the entropy with zzzz and wait for the input debounce. Compare the mnemonic, the address rows, and the entropy bit count with their values before the replacement. (Payloads: `0123456789abcdef0123456789abcdef`, `zzzz`, `????`, `gggg`)
- **Observed Result:** The hex value autodetected as hexadecimal, kept 128 bits, and Mnemonic.toMnemonic set the phrase to "abuse boss fly battle rubber wasp afraid hamster guide essence vibrant tattoo", after which phraseChanged ran. Entropy.fromString("zzzz") returned the card alphabet with zero events and an empty bit string. setMnemonicFromEntropy then returned without changing that phrase, after setting the bit and word counts to 0. entropyChanged called only hidePending: clearDisplay and phraseChanged did not run, so the phrase and the address list from the hex value stayed and no validation error was shown. ???? and gggg did the same. A whitespace-only value took the blank branch, cleared the phrase, and showed Blank entropy.
- **Impact & Priority Rationale:** The previous mnemonic stays beside entropy that produced zero bits, and the unchanged-phrase branch does not refresh or clear derived address rows or private keys. No error is shown. A backup of the new entropy text does not regenerate the keys still shown for that mnemonic. Any non-blank entropy value with no symbols in the active alphabet takes this path. Autodetect yields zero events for zzzz, ????, and gggg, and an explicit hexadecimal selection does the same for zzzz. The blank handler does not catch them because they do not trim to empty.
- **Smallest Source Fix:** In the unchanged-phrase branch, treat zero extracted symbols like blank entropy: clear the mnemonic, split cards, and derived keys, then show an error. Show the error after clearDisplay so clearDisplay does not hide it.

Smallest fix in `src/js/index.js`:

```javascript
        else {
            var parsed = entropyTypeAutoDetect ? Entropy.fromString(DOM.entropy.val()) : Entropy.fromString(DOM.entropy.val(), DOM.entropyTypeInputs.filter(":checked").val());
            if (parsed.binaryStr.length == 0) {
                clearDisplay();
                clearEntropyFeedback();
                DOM.phrase.val("");
                DOM.phraseSplit.val("");
                showValidationError("No entropy symbols matched the selected alphabet");
                return;
            }
            hidePending();
        }
```

#### 14. [LOW] Opening entropy details can reinterpret generator hex and replace the mnemonic

- **Fingerprint:** `bip39.entropy.generator-hex-autodetect-reparse` | **Confidence:** `high` | **Likelihood:** `low` | **Impact:** `high`
- **Source Locations:** `src/js/index.js:697`, `src/js/index.js:249`, `src/js/index.js:1881`, `src/js/entropy.js:299`, `src/js/index.js:1933`
- **Lower-Trust Principal / Trigger:** The operator is the victim. The page replaces the wallet it just generated with one derived from a lower base of the same displayed string, so a backup taken on one side of that click does not spend coins sent to the address shown on the other side.
- **Conditions:** user_interaction: The operator generates a mnemonic while entropy details are hidden, then enables Show entropy details. generateClicked returns immediately while that panel is already open, and the generate container is hidden. data_state: The hexadecimal encoding of the generated bytes contains only digits 0-9. For 8, 16, 32, and 40 hex characters those probabilities are about 0.023, 0.00054, 2.94e-7, and 6.84e-9. Binary, dice, and base-6 strings are subsets of that event and take earlier getBase branches.
- **Bounded Reproduction:** Load the page and confirm the hexadecimal entropy radio is the one marked in the HTML. Generate is not required for the re-parse itself. Enable Show entropy details and enter 17354137, which is the hex of bytes 0x17 0x35 0x41 0x37. Observe the detected type base 10, 24 total bits, and an empty mnemonic. Explicit hexadecimal of the same string is the 3-word mnemonic blame present evidence. Replace the entropy with 17354137449721678802176252727057. Observe base 10, 90 bits, and the 6-word mnemonic exercise describe angry torch road blood. Explicit hexadecimal is the 12-word mnemonic blame present evidence matrix improve record cactus drill girl near orchard puppy. (Payloads: `17354137`, `17354137449721678802176252727057`)
- **Observed Result:** 17354137 autodetects as base 10, 24 bits truncated to 0, and yields no mnemonic, while toMnemonic of those bytes and explicit hexadecimal both yield blame present evidence. 17354137449721678802176252727057 autodetects as base 10, 90 bits truncated to 64, and yields exercise describe angry torch road blood, while explicit hexadecimal yields blame present evidence matrix improve record cactus drill girl near orchard puppy.
- **Impact & Priority Rationale:** The mnemonic changes after generation whenever the hex is all decimal. An 8-digit value is cleared. Longer values are kept only in multiples of 32 of the shorter bit string, so the replacement is a shorter mnemonic or empty. The demonstrated 32-digit value turns a 12-word key into 6 words. Funds sent to the address shown before the panel was opened are not recoverable from the replacement backup. The original hex remains in the entropy field, and choosing hexadecimal restores the original mnemonic. At the default 15 words the generated hex is all decimal about once in 146 million draws, and at 12 words about once in 3.4 million. The page also offers 3- and 6-word generation, where the same event is about 2.3 percent and 0.054 percent, and those lengths are already warned as low entropy.
- **Smallest Source Fix:** When the generator writes hexadecimal entropy, pin the alphabet the same way the mnemonic-to-entropy path already does. Manual ambiguous input can keep autodetect.

Smallest fix in `src/js/index.js`:

```javascript
var entropyHex = uint8ArrayToHex(data);
DOM.entropy.val(entropyHex);
DOM.entropyMnemonicLength.val("raw");
DOM.entropyTypeInputs.prop("checked", false);
DOM.entropyTypeInputs.filter("[value='hexadecimal']").prop("checked", true);
entropyTypeAutoDetect = false;
return words;
```

#### 15. [LOW] A zero split-card seed prints the full mnemonic on every card

- **Fingerprint:** `bip39.entropy.split-card-lcg-zero-seed` | **Confidence:** `high` | **Likelihood:** `low` | **Impact:** `high`
- **Source Locations:** `src/js/index.js:1827`, `src/js/index.js:1833`, `src/js/index.js:1837`, `src/js/index.js:1846`
- **Lower-Trust Principal / Trigger:** No separate attacker input is required. For an affected mnemonic, every printed card is the whole secret, so the loss of any one card reveals the wallet while the page still presents the text as a 2-of-3 split.
- **Conditions:** data_state: The first 32-bit word of SHA-256(phrase), as the signed word SJCL returns, is 0, 2147483647, or -2147483647. Those are the only three signed 32-bit values that produce seed 0, about one mnemonic in 1.43 billion. user_interaction: Show split mnemonic cards is enabled, which displays the textarea filled by writeSplitPhrase.
- **Bounded Reproduction:** Use the 12-word fixture abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about. Compute the seed exactly as writeSplitPhrase does: Math.abs(firstSjclSha256Word) % 2147483647. Run the same selection loop with the first hash word forced to 0, 2147483647, and -2147483647. Compare each card with the original word list, count XXXX tokens, and compute the one-card hack-time string from the word count. (Payloads: `sha256-word:0`, `sha256-word:2147483647`, `sha256-word:-2147483647`)
- **Observed Result:** All three hash words produce seed 0. On the abandon fixture every selected index is -1, each card missing count is 0, and each card text is the full phrase. The warning is still Time to hack with only one card: 109 seconds. That fixture's real sjcl word hides 4 words per card and reconstructs from every pair. The same loop on 2000 other 12-word phrases, hashed with this repository's sjcl, hid 4 words per card and reconstructed from every pair, with no seed of 0.
- **Impact & Priority Rationale:** Every card contains the complete mnemonic, so the 2-of-3 storage procedure provides no loss threshold. The one-card crack-time sentence is still shown, 109 seconds for a 12-word phrase. Only three of the 2^32 possible first hash words reach seed 0, about one mnemonic in 1.43 billion. Two thousand sampled 12-word phrases did not hit it.
- **Smallest Source Fix:** Keep the Park-Miller state inside 1..2147483646, and if a selection index is outside the remaining list, stop and show an error instead of emitting unredacted cards.

Smallest fix in `src/js/index.js`:

```javascript
var seed = Math.abs(sjcl.hash.sha256.hash(phrase)[0]) % 2147483647;
if (seed === 0) {
    seed = 1;
}
while (left.length > 0) {
    groupI = (groupI + 1) % 3;
    seed = seed * 16807 % 2147483647;
    if (seed === 0) {
        seed = 1;
    }
    var selected = Math.floor(left.length * (seed - 1) / 2147483646);
    if (selected < 0 || selected >= left.length) {
        DOM.phraseSplit.val("");
        DOM.phraseSplitWarn.text("Split failed closed: shuffle index out of range.");
        return;
    }
    group[groupI].push(left[selected]);
    left.splice(selected, 1);
}
```

#### 16. [LOW] RSK, Tron, and Cosmos-family private keys drop leading zero bytes

- **Fingerprint:** `coin-encoder/unpadded-private-scalar` | **Confidence:** `high` | **Likelihood:** `low` | **Impact:** `medium`
- **Source Locations:** `src/js/index.js:452`, `src/js/index.js:1244`, `src/js/index.js:1330`
- **Lower-Trust Principal / Trigger:** The operator copies the private key shown for the account into a fixed-width secp256k1 import. The bundled ethUtil.privateToAddress rejects the displayed 31-byte value, so that import does not reconstruct the account whose address was derived from the 32-byte scalar.
- **Conditions:** data_state: The derived scalar's most significant byte is zero, about one index in 256. On the public test seed that happens at m/44'/137'/0'/0/46, which is the RSK BIP44 path. Tron, Cosmos Hub, THORChain, Terra, and Starname use coin types 195, 118, 931, 330, and 234, so this same path is not their default row; the omission applies on those paths when that coin's scalar starts with zero. user_interaction: The operator supplies the seed, selects RSK, Tron, THORChain, Terra, Cosmos Hub, or Starname, and reads the private-key column for an index whose scalar has a leading zero. Index 46 is past the default 20 generated rows.
- **Bounded Reproduction:** Load the public test seed with HDNode.fromSeedHex. The Bitcoin network object and the RSK network object produce the same scalar. Derive m/44'/137'/0'/0/46. Compare keyPair.d.toBuffer() with keyPair.d.toBuffer(32). Format the short buffer with bufferToHex, hex, and base64, which is what RSK, Tron, THORChain, Terra, Cosmos, and Starname write. Call ethUtil.isValidPrivate and ethUtil.privateToAddress on the short buffer and on the 32-byte buffer. (Payloads: `20da140d3dd1df8713cefcc4d54ce0e445b4151027a1ab567b832f6da5fcc5afc1c3a3f199ab78b8e0ab4652efd7f414ac2c9a3b81bceb879a70f377aa0a58f3`, `m/44'/137'/0'/0/46`)
- **Observed Result:** toBuffer() is 31 bytes and toBuffer(32) is 32. The RSK string is 0x7f4d11505adbf6bac1583db2da9a9b4957a579a839641e07a5058d650b6b2f. The scalar that matches the address is 0x007f4d11505adbf6bac1583db2da9a9b4957a579a839641e07a5058d650b6b2f. Tron, THORChain, and Terra hex is the 31-byte form without 0x. The displayed base64 f00RUFrb9rrBWD2y2pqbSVeleag5ZB4HpQWNZQtrLw== decodes to those 31 bytes; the 32-byte base64 is AH9NEVBa2/a6wVg9stqam0lXpXmoOWQeB6UFjWULay8=. ethUtil.isValidPrivate is false for the short buffer and true for the 32-byte buffer. privateToAddress throws 'private key length is invalid' on the short buffer and returns 3663c9d0811d74ec1cb5a27c33a5b580a9dc6a99 for the 32-byte buffer, the same address as the key's public key. bigi.fromBuffer of the short buffer equals the original scalar.
- **Impact & Priority Rationale:** The row address is computed from the 32-byte scalar. The displayed secret is 31 bytes, and the bundled ethUtil fixed-width check rejects it, so that import does not reproduce the account. Only scalars whose first byte is zero are shortened, about one derived index in 256, and only the RSK, Tron, THORChain, Terra, Cosmos, and Starname encoders omit the width.
- **Smallest Source Fix:** Serialize every secp256k1 private key with an explicit 32-byte width before hex or base64 encoding, matching the Ethereum, Nebulas, EOS, FIO, and Whitecoin calls already in this function.

Smallest fix in `src/js/index.js`:

```javascript
privkey = libs.ethUtil.bufferToHex(keyPair.d.toBuffer(32)); // RSK
privkey = keyPair.d.toBuffer(32).toString('hex'); // TRX, RUNE, LUNA
privkey = keyPair.d.toBuffer(32).toString('base64'); // ATOM, IOV
```

#### 17. [LOW] Derivation path checks accept empty segments and index 2^31

- **Fingerprint:** `src/js/index.js:findDerivationPathErrors.isnan-depth-and-2e31` | **Confidence:** `high` | **Likelihood:** `low` | **Impact:** `high`
- **Source Locations:** `src/js/index.js:1018`, `src/js/index.js:1058`, `src/js/index.js:812`
- **Lower-Trust Principal / Trigger:** The operator types a custom path and trusts the path column. The key is derived from a shorter or hardened path that the column does not show.
- **Conditions:** user_interaction: The operator uses the editable BIP32 or BIP141 path and includes an empty segment, or enters the index 2147483648. data_state: A root key exists, so path validation gets past the missing-root-key check and derivation runs.
- **Bounded Reproduction:** Load the extracted findDerivationPathErrors and calcBip32ExtendedKey with a root key from the public BIP39 test seed 5eb00bbddcf069084889a8ab9155568165f5c453ccb85e70811aaed6f6da5fc19a5ac40b389cd370d086206dec8aa6c43daea6690f20ad3d8d48b2d2ce9e38e4. Run the page checks and the page derivation loop on m/44'//0 and m/2147483648, and compare the extended key and the first address row with m/44'/0 and m/0'. Repeat m/0//1 and m/0'/1/ with BIP32 test vector 1 seed 000102030405060708090a0b0c0d0e0f, and compare each raw string with HDNode.derivePath. (Payloads: `m/44'//0`, `m/44'/0`, `m/2147483648`, `m/0'`, `m/2147483648'`, `5eb00bbddcf069084889a8ab9155568165f5c453ccb85e70811aaed6f6da5fc19a5ac40b389cd370d086206dec8aa6c43daea6690f20ad3d8d48b2d2ce9e38e4`, `000102030405060708090a0b0c0d0e0f`, `m/0//1`, `m/0'/1/`)
- **Observed Result:** m/44'//0, m/2147483648, and m/2147483648' returned no validation error. On the public test seed, m/44'//0 and m/44'/0 produced the same extended key and the same node address 1JWXtpmSCTEJgNAmx9mAiZmEpxT5yKHxjK; the first address row was 19WrNkbFMPZWwzX2BcAX2rfjX3XvbM7V4v, labeled m/44'//0/0. m/2147483648 and m/0' produced the same extended key and the same node address 15E71CDmjirqPGsS9bzuvKXHPCwnwwn93T; the first address row was 1Q5FHbm75ZYDnHkGgBC2y8cCn8cTrqK37v, labeled m/2147483648/0. m/2147483648' then threw Expected UInt31, got Number 2147483648. On BIP32 test vector 1, m/0//1 matched m/0/1 and m/0'/1/ matched m/0'/1, while HDNode.derivePath rejected both raw strings.
- **Impact & Priority Rationale:** The extended key and the address row belong to the collapsed or hardened path, while the path column shows the raw text. Index 2147483648 is the same key as m/0'. A standard BIP32 parser rejects the empty-segment string, so restoring from the displayed path does not recreate that key. BIP44, BIP49, and BIP84 paths are assembled from numeric fields. The operator has to type a double slash, a trailing slash, or the integer 2147483648 into the editable BIP32 or BIP141 path.
- **Smallest Source Fix:** In findDerivationPathErrors, reject a segment whose parsed index is NaN and reject an index greater than or equal to 2^31. calcForDerivationPath already returns before calcBip32ExtendedKey when that check returns an error, so these paths are not derived.

Smallest fix in `src/js/index.js`:

```javascript
var indexValue = parseInt(index.replace("'", ""), 10);
if (isNaN(indexValue)) {
    return "Invalid number at depth " + depth;
}
if (indexValue < 0 || indexValue >= maxIndexValue) {
    return "Value of " + indexValue + " at depth " + depth + " must be less than " + maxIndexValue;
}
```

### 1.5 Needs Validation

| Title | Repository Trace | Exact Blocker | Bounded Local Next Step | Owner-Observed Check |
|---|---|---|---|---|
| *(None — 0 unresolved items)* | — | — | — | — |

All 17 candidate findings passed independent Phase 3 and Phase 5 verification (`audit/NEEDS-VALIDATION.md`).

### 1.6 Hardening Notes & Positive Patterns

#### Positive Controls Observed
- **No `Math.random()` fallback:** `generateRandomPhrase()` (`src/js/index.js:681`) and `Mnemonic.generate()` (`src/js/jsbip39.js`) require `window.crypto.getRandomValues` and fail without falling back to weak PRNGs.
- **Zero runtime network I/O or persistent browser storage:** `src/` contains zero `fetch`, `XMLHttpRequest`, `WebSocket`, `localStorage`, `sessionStorage`, or `indexedDB` calls; all wordlists and crypto libraries run locally in memory.
- **No reflected/DOM XSS in entropy or split-card sinks:** Entropy character/card-suit rendering (`src/js/index.js:1972`) restricts HTML tags strictly to hardcoded `<span class='card-suit ...'>` tokens, and split-card timing (`src/js/index.js:1862`) uses constant literals.
- **Core BIP39 / BIP32 / SegWit vector conformance:** Default 2048-round BIP39 PBKDF2-HMAC-SHA512 seeds, BIP32 vector 1/2 derivations, Base6/Base10 debiasing, and standard BTC/ETH BIP44 addresses match reference test vectors.

#### Defense-in-Depth Hardening Recommendations (Non-Vulnerability Backlog)
1. **No Content-Security-Policy (CSP):** `src/index.html` lacks a `<meta http-equiv="Content-Security-Policy">` tag. Adding `default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; form-action 'none'; base-uri 'none';` (once inline scripts/styles are bundled cleanly) enforces strict offline isolation even if opened inside a compromised server origin.
2. **External link hardening:** All 38 `target="_blank"` anchors in `src/index.html` lack `rel="noopener noreferrer"`, and two (`http://bip32.org/`, `http://getbootstrap.com/`) use cleartext HTTP.
3. **Incomplete Visual Privacy & Secret Clearing:**
   - `body.visual-privacy .private-data { display: none; }` (`src/css/app.css:106`) fails to hide the `CSV` tab textarea (`.csv`, which exports private keys) or `.qr-container` hover overlays.
   - `#phraseSplit` (`src/index.html:247`) and `#bip85Field` (`src/index.html:356`) omit `autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"`.
   - `clearDerivedKeys()` (`src/js/index.js:1600`) clears BIP44 keys and `#extended-priv-key`/`#extended-pub-key`, leaving `#seed`, `#bip49accountXprv/Xpub`, `#bip84accountXprv/Xpub`, and `#bip85Field` populated when a blank/invalid phrase triggers an early return.
   - `findPhraseErrors()` (`src/js/index.js:857`) writes the unmatched token via `console.log`, leaking near-mnemonic typos to browser DevTools logs.
4. **Additional Edge-Case Bugs Observed During Hunting:**
   - Cancelling a root-key edit prompt while a mnemonic/passphrase is present executes `DOM.rootKey.val(bip32RootKey)` (`src/js/index.js:432`), writing `"[object Object]"` into `#root-key`.
   - BIP38 encryption (`src/js/index.js:1270`) passes unpadded `keyPair.d.toBuffer()` instead of `toBuffer(32)`; 1-in-256 scalars with a leading `0x00` byte throw `Invalid private key length` and silently drop that row.
   - The "Use hardened addresses" checkbox is only rejected on xpub inputs when the `BIP32` tab is active (`!bip32TabSelected()`); checking it on BIP44/49/84/141 with an xpub throws `deriveHardened` errors instead of showing a clean validation message.
   - `hasStrongRandom()` (`src/js/index.js:1637`) only checks `'crypto' in window && window['crypto'] !== null`, not `typeof window.crypto.getRandomValues === 'function'`.
   - `compile.py` does raw string replacement without escaping `</script>` / `</style>` sequences or validating relative paths against traversal.
   - `tests/spec/support/jasmine.json` configures `spec_files: ["**/*[sS]pec.js"]`, which skips `tests/spec/tests.js` when running bare `jasmine`.

### 1.7 Coverage Ledger & Critic Summary

| # | Coverage Unit Surface | Attack Class | Status | Hunter | Findings Linked |
|---:|---|---|---|---|---|
| 1 | `compile.py standalone HTML builder and dev_env_setup.sh environment script` | `Mutable and unbound build inputs` | `candidate` (Wave 1) | `hunter-build2` | `dev_env_setup.sh:unverified-remote-exec` |
| 2 | `Dependency declarations across libs/combined, libs/*, and tests/package.json` | `Dependency source and namespace confusion` | `covered` (Wave 1) | `hunter-libs-pkg` | None |
| 3 | `Release workflow (release_process.md) and test suite entry (tests/spec/tests.js, tests/spec/support/jasmine.json)` | `Release authorization and signing-policy gaps` | `candidate` (Wave 1) | `hunter-build2` | `release_process.md:signature-omits-standalone-artifact` |
| 4 | `Repository-wide obvious security checks: secrets, TODO/FIXME/HACK, dynamic eval/Function, HTTP links, CSP/headers, lockfile CVEs` | `Obvious things` | `covered` (Wave 1) | `hunter-repo-hygiene` | None |
| 5 | `External links (target=_blank), DOM IDs/names, jQuery/Bootstrap object handling, global namespace` | `Client-side navigation confusion` | `covered` (Wave 1) | `hunter-ui-client` | None |
| 6 | `Browser DOM inputs, URL hash language selector, entropy/split-card .html() sinks, QR canvas, CSV output` | `DOM-based XSS` | `covered` (Wave 1) | `hunter-ui-client` | None |
| 7 | `Secret retention in DOM, autocomplete/form history, visual-privacy CSS toggle, console.log, CSV/QR/split outputs` | `Browser-storage disclosure and stale authorization` | `covered` (Wave 1) | `hunter-ui-client` | None |
| 8 | `Vendored prebuilt bundle (src/js/bip39-libs.js), vendored jquery/bootstrap/sjcl, and libs/* sources` | `Generated-source and codegen provenance gaps` | `covered` (Wave 1) | `hunter-libs-pkg` | None |
| 9 | `Manual entropy parsing, base autodetect, charset filtering, SHA-256 truncation` | `Cryptography and secrets` | `candidate` (Wave 1) | `hunter-entropy` | `bip39.entropy.generator-hex-autodetect-reparse`, `bip39.entropy.filtered-empty-keeps-prior-mnemonic` |
| 10 | `Per-coin HD key derivation and address/pubkey/WIF encoding across 205 network entries` | `Cryptography and secrets` | `candidate` (Wave 2) | `hunter-coins-w2` | `coin-encoder/elastos-address-not-bound-to-account`, `coin-encoder/base58-priv-slice-non-wif` |
| 11 | `BIP32/44/49/84/141/85 derivation paths, xprv/xpub root-key & raw seed entry, BIP38 WIF encryption` | `Business logic` | `candidate` (Wave 1) | `hunter-deriv32` | `src/js/index.js:findDerivationPathErrors.isnan-depth-and-2e31`, `src/js/index.js:calcBip85:parseInt-prefix`, `src/js/index.js:calcForDerivationPath:stale-bip32ExtendedKey` |
| 12 | `Cross-component interactions: BCH/SLP/LTC network overrides, segwit prefix fallback catches, seed/root/entropy transitions, compile.py output` | `Chained vulnerabilities and trust boundaries` | `candidate` (Wave 1) | `hunter-ui-flows` | `coin-encoder/unbound-network-version`, `coin-encoder/segwit-replaces-coin-address`, `src/js/index.js:litecoinUseLtubChanged.testnet`, `bip39.pbkdf2.unvalidated-iteration-count` |
| 13 | `Anomalous/legacy/half-finished paths: isNaN(depth), Elastos/ZBC/XLM path overrides, 2^31 index boundary, unused networks/deps` | `Wildcard` | `candidate` (Wave 1) | `hunter-ui-flows` | `src/js/index.js:findDerivationPathErrors.isnan-depth-and-2e31`, `src/js/index.js:calcAddressForELA.bip32-path-label` |
| 14 | `CSPRNG mnemonic generation (#generate, generateRandomPhrase, Mnemonic.generate)` | `Cryptography and secrets` | `candidate` (Wave 1) | `hunter-entropy` | `bip39.entropy.generator-hex-autodetect-reparse` |
| 15 | `Entropy edge states, raw trailing bit truncation, split-card LCG shuffle, zxcvbn crack-time display` | `Business logic` | `candidate` (Wave 1) | `hunter-entropy` | `bip39.entropy.split-card-lcg-zero-seed`, `bip39.entropy.filtered-empty-keeps-prior-mnemonic` |
| 16 | `BIP39 mnemonic normalization, wordlist validation, checksum check, PBKDF2-HMAC-SHA512` | `Cryptography and secrets` | `candidate` (Wave 1) | `hunter-deriv39` | `bip39.pbkdf2.unvalidated-iteration-count`, `bip39.mnemonic.membership-before-nfkd` |

- **Ledger Totals:** **16** units total — **10** `candidate` (all resolved into the 17 confirmed findings), **6** `covered` (no vulnerabilities), **0** `blocked`, **0** `deferred`.
- **Critic Verification:** Two independent Coverage Critic passes executed: Pass 1 returned `stop: true` (`missing_units: []`, confirming complete 9-area surface coverage across Wave 1 + Wave 2); Pass 2 (post-Wave 2 consolidation) returned `stop: true` with zero gaps or duplicate IDs.

---

## 2. Dependency & Package Update Plan

### 2.1 Why the Current Dependency Chain Must Be Replaced

1. **Broken & Unauthenticated Git Protocols:** `libs/combined/package.json` uses `git://github.com/...` for 5 direct dependencies (`bitcoinjs-lib`, `groestlcoinjs-lib`, `bip38grs`, `bchaddrjs-slp`, `elastos-wallet-js`). GitHub disabled unauthenticated `git://` in 2022, and `libs/combined/package-lock.json` resolves them to `git+ssh://git@github.com/...`, breaking clean CI installs without SSH keys. Two tags (`bitcoinjs-lib#v3.3.2_16bit`, `groestlcoinjs-lib#3.3.2`) and transitive `bs58grscheck` also lack lockfile integrity hashes.
2. **Stale & Vulnerable Cryptography / UI Packages:** The 3.52 MB `src/js/bip39-libs.js` bundle embeds `elliptic@6.5.4` (multiple ECDSA key-recovery/malleability/validation CVEs), `jsrsasign@8.0.24` (CVSS 9.3 ASN.1/ECDSA signature CVEs — **dead direct dependency** pulled in by `elastos-wallet-js` even though `libs/combined/index.js` never imports it!), `axios@0.18.1` + `follow-redirects@1.5.10` (pulled in by `nebulas@0.5.6` for RPC HTTP calls never used here), `lodash@4.17.20`, `crypto-js@3.1.9-1`, and Browserify's Node crypto polyfills (`browserify-sign@4.2.1`, `cipher-base@1.0.4`, `sha.js@2.4.11`), alongside unminified `jquery@3.2.1` (XSS CVEs) and EOL `bootstrap@3.4.1`.
3. **Massive Dead Weight:** `zxcvbn@4.4.2` (~800 KB of English password frequency dictionaries), `jsrsasign`, `nebulas` (includes `NVM.run` `eval` and `axios`), `elastos-wallet-js`, `unorm@1.6.0` (obsolete ES5 polyfill unused in `src/`), `base32.js` (unused export), and `javascript-biginteger@0.9.2` (1 line replaceable by `BigInt`).
4. **Legacy Sub-Packages:** `libs/base-x`, `libs/bitcoinjs-bip38`, `libs/bitcoinjs-lib`, `libs/ethereumjs-util`, `libs/nanocurrency-web`, and `libs/stellar-util` are pre-v0.4.0 single-library directories no longer imported by `src/` (`libs/stellar-util/package-lock.json` still resolves `http://registry.npmjs.org`).

### 2.2 Complete Dependency Inventory (Verified Dec 2026)

#### A. Vendored Files in `src/`

| Artifact | Current Version | Size | Latest (Dec 2026) | Known CVEs / Status | Disposition & Replacement |
|---|---:|---:|---|---|---|
| `src/js/jquery-3.2.1.js` | `3.2.1` | 268,039 B | `4.1.0` | **CVE-2020-11022**, **CVE-2020-11023** (XSS in `htmlPrefilter` / DOM manip); unminified | **Remove** — rewrite ~80 jQuery bindings to native DOM (`document.querySelector`, `classList`, `textContent`) |
| `src/js/bootstrap.js` + `src/css/bootstrap.css` | `3.4.1` | 221,417 B | `5.3.9` | **EOL v3 branch** (3.4.1 patched CVE-2018-20677; unmaintained since 2019) | **Remove** — replace tabs/grid/alerts with <10 KB modern CSS + accessible native JS tabs |
| `src/css/bootstrap.css.map` | `3.4.1` | 390,887 B | N/A | Unused sourcemap shipped in `src/css/` | **Remove** immediately |
| `src/js/sjcl-bip39.js` | Custom slice (~1.0.x) | 31,723 B | `1.0.9` (**[DEPRECATED]**) | Upstream SJCL officially deprecated; custom slice has `count || 1000` bug and dual BSD/GPL-2.0 header | **Remove** — replace SHA-256, SHA-512, HMAC-SHA512, PBKDF2 with `@noble/hashes@2.4.0` (MIT, audited) |
| `src/js/jsbip39.js` | Custom (~2013 fork) | 8,690 B | Replaced | Mutates global `PBKDF2_ROUNDS`, accepts unvalidated counts, omits NFKD before language lookup | **Remove** — replace with `@scure/bip39@2.4.0` (MIT, audited) + explicit PBKDF2 round helper |
| `src/js/bip39-libs.js` | `0.4.0` bundle | 3,516,730 B | Rebuilt | Monolithic Browserify + UglifyJS bundle; unverified provenance, dead deps, old CVEs | **Replace** — Vite ESM bundle of `@scure/*` + `@noble/*` (~150–250 KB total HTML) |
| `src/js/bitcoinjs-extensions.js` | Custom | 36,017 B | Pruned | 171 altcoin parameters (3 completely unused: `gamerscoin`, `zetacoin`, `cryptoescudo`) | **Slim & Migrate** — keep only active UTXO params (BTC, Testnet, RegTest, LTC, DOGE, BCH) as clean TS/JS config |
| `src/js/segwit-parameters.js` | Custom | 15,934 B | Pruned | 25 altcoin segwit definitions; unused outside BTC/LTC/Testnet after slim-down | **Slim & Migrate** — fold BTC/Testnet/RegTest/LTC SegWit + Taproot params into unified coin config |
| `src/js/*-util.js` (7 files) | Custom | 4,808 B | Pruned | `ripple-util.js`, `jingtum-util.js`, `casinocoin-util.js` slice BIP38 ciphertexts; 5 files for removed coins | **Keep `ripple-util` logic (fixed)** via `@scure/base`; **remove** `jingtum`, `casinocoin`, `eos`, `fio`, `cosmos` (inline 15 lines if ATOM kept), `xwc` |
| `src/js/wordlist_*.js` (10 files) | BIP39 official | ~224.6 KB | `@scure/bip39` wordlists | Valid lists, loaded upfront as 10 global `<script>` tags | **Replace** with `@scure/bip39/wordlists/*` ESM modules (identical BIP39 canonical words, UTF-8 NFKD clean) |

#### B. Direct Dependencies in `libs/combined/package.json` (All 25 + 2 DevDeps)

| Package | Locked / Spec | Latest (Dec 2026) | Maint. Status | Advisories / Notes | Recommended Action |
|---|---|---|---|---|---|
| `bitcoinjs-lib` | `3.3.2` (`git://...#v3.3.2_16bit`) | `7.0.5` | Active (upstream) | Custom 2018 fork; lacks Taproot (BIP340/341/86); pulls `ecurve`, `bigi`, `elliptic` | **Replace** with `@scure/bip32@2.4.0` + `@scure/btc-signer@2.4.1` |
| `ethereumjs-util` | `6.0.0` | `@ethereumjs/util@10.1.3` | Legacy unmaintained | Replaced by scoped monorepo package | **Replace** with `@noble/hashes@2.4.0` (`keccak_256`) + 25-line EIP-55 helper (or `@ethereumjs/util@10.1.3`) |
| `bip38` | `2.0.2` | `3.1.2` | Maintained | Used for optional WIF passphrase encryption; older `scryptsy`/`ecurve` stack | **Upgrade** to `bip38@3.1.2` (or keep opt-in / dynamic / implement cleanly over `@noble/hashes/scrypt`) |
| `bip85` | `0.0.3` | `1.0.0` | Low activity | Old version; pulls `bitcoinjs-lib` v3/v5 transitive deps | **Upgrade** to `bip85@1.0.0` or implement BIP85 directly in ~60 lines using `@scure/bip32` + `@noble/hashes` HMAC-SHA512 |
| `bech32` | `1.1.4` | `2.0.0` | Maintained | Lacks Bech32m (BIP350) needed for Taproot | **Replace** with `@scure/base@2.4.0` (supports Bech32 & Bech32m natively) |
| `bs58` | `4.0.1` (`^4.0.1`) | `6.0.0` | Maintained | Older Base58 wrapper | **Replace** with `@scure/base@2.4.0` (`base58`, `createBase58check`) |
| `base-x` | `3.0.7` | `5.0.1` | Maintained | Only needed for XRP Base58 alphabet if kept | **Replace** with `@scure/base@2.4.0` (`base58xrp` built in!) |
| `bchaddrjs` | `0.4.4` | `0.5.2` | Low activity | Used only for CashAddr / BitPay BCH conversion | **Replace** with `bech32cashaddr@1.0.0` or `bchaddrjs@0.5.2` (or 60-line CashAddr encoder over `@scure/base`) |
| `bchaddrjs-slp` | `0.2.8` (`git://`) | Dead / niche | Unmaintained | SLP token fork; broken `git://` spec | **Remove** (drop SLP coin) |
| `bip38grs` | `2.0.2` (`git://`) | `2.0.x` | Niche | Broken `git://` spec + floating `bs58grscheck` URL | **Remove** (drop Groestlcoin) |
| `groestlcoinjs-lib` | `3.3.2` (`git://#3.3.2`) | Niche | Niche | Broken `git://` spec; no integrity hash in lockfile | **Remove** (drop Groestlcoin) |
| `elastos-wallet-js` | `1.0.9` (`git://`) | Abandoned | Unmaintained | Pulls `jsrsasign@8.0.24` (CVSS 9.3), `lodash@4.17.20`, `elliptic@6.5.4`; has account-0 derivation bug | **Remove** (drop Elastos) |
| `handshake-util` | `1.2.0` | Abandoned | Unmaintained | Niche coin | **Remove** (drop Handshake) |
| `nanocurrency-web` | `1.3.0` (`^1.2.2`) | `2.0.0` | Maintained | Pulls `crypto-js@3.1.9-1` | **Remove** (drop Nano; if kept later, upgrade to `2.0.0` which uses `@noble/hashes`) |
| `nebulas` | `0.5.6` | Abandoned | Unmaintained | Pulls `axios@0.18.1` (CVEs), `follow-redirects@1.5.10`, `jssha *`, `eval` in `NVM.run` | **Remove** (drop Nebulas) |
| `stellar-base` | `0.10.0` (`^0.10.0`) | `@stellar/stellar-base@15.0.0` / `stellar-hd-wallet@2.0.2` | Maintained | Old version pulls `lodash@4.17.20`, `tweetnacl@1.0.3`, `sha.js@2.4.11` | **Replace** with `stellar-hd-wallet@2.0.2` (uses `@noble/ed25519` + `@noble/hashes`) or 35 lines StrKey + SLIP-0010 |
| `ed25519-hd-key` | `1.2.0` (`^1.0.0`) | `2.0.0` | Maintained | Pulls `tweetnacl@1.0.3` | **Replace** with direct 35-line SLIP-0010 Ed25519 over `@noble/curves/ed25519` + `@noble/hashes/hmac` (or `ed25519-hd-key@2.0.0`) |
| `kjua` | `0.6.0` | `0.10.0` | Maintained | QR rendering | **Upgrade** to `kjua@0.10.0` or a ~3 KB zero-dep SVG QR generator |
| `fast-levenshtein` | `2.0.6` | `3.0.0` | Maintained | Used only for "did you mean?" typo hints | **Upgrade** to `3.0.0` or inline 20-line Damerau-Levenshtein helper |
| `zxcvbn` | `4.4.2` | `4.4.2` | Maintenance-only | **~800 KB** dictionary; measures English password heuristics, misleading for dice/hex entropy | **Remove** — replace with exact combinatorial bit-entropy & crack-time formula |
| `unorm` | `1.6.0` | `1.6.0` | Obsolete polyfill | **Unused in `src/`**; native `String.prototype.normalize("NFKD")` is built into all browsers | **Remove** |
| `javascript-biginteger` | `0.9.2` | Abandoned | Unmaintained | Used once (`src/js/index.js:1899`) to convert 64-char SHA-256 hex to binary | **Remove** — replace with `BigInt("0x" + hex).toString(2).padStart(256, "0")` |
| `buffer` | `5.7.1` (`^5.4.3`) | `6.0.3` | Maintenance | Node Buffer polyfill for Browserify | **Remove** — use native `Uint8Array` & `DataView` via `@scure/*` |
| `create-hash` | `1.2.0` (`^1.2.0`) | `1.2.0` | Legacy shim | Pulls `sha.js@2.4.11`, `cipher-base@1.0.4`, `ripemd160@2.0.2` | **Remove** — use `@noble/hashes` (`sha256`, `sha512`, `ripemd160`) |
| `jsrsasign` | `8.0.24` (`^8.0.19`) | `11.x` | Legacy | **CVE-2021-30246**, **CVE-2026-4598**, **CVE-2026-4599** (CVSS 9.3); **unused in `index.js`** | **Remove** |
| `browserify` *(dev)* | `16.5.2` (`^16.2.3`) | `17.0.1` | Legacy | Pulls `crypto-browserify`, `vm-browserify`, `minimist@1.2.5` | **Replace** with `vite@8.3.5` + `vite-plugin-singlefile@2.3.4` |
| `uglify-es` *(dev)* | `3.3.9` (`^3.3.9`) | Deprecated | Unmaintained | Abandoned ES6 fork of UglifyJS | **Replace** with `esbuild` (bundled in Vite 8) |

#### C. Vulnerable Transitive Packages in `libs/combined/package-lock.json` (Eliminated by Migration)

| Package | Locked Version | Pulled By | Known Advisories | Eliminated When Replacing |
|---|---|---|---|---|
| `jsrsasign` | `8.0.24` | `elastos-wallet-js` (+ direct unused dep) | **CVE-2021-30246**, **CVE-2026-4598**, **CVE-2026-4599** (CVSS 9.3) | Drop `elastos-wallet-js` + unused direct entry |
| `axios` | `0.18.1` | `nebulas@0.5.6` | **CVE-2019-10742**, **CVE-2020-28168**, **CVE-2021-3749** (ReDoS/SSRF) | Drop `nebulas` |
| `follow-redirects` | `1.5.10` | `axios@0.18.1` | **CVE-2022-0155**, **CVE-2022-0536**, **CVE-2023-26159**, **CVE-2024-28849** | Drop `nebulas` |
| `elliptic` | `6.5.4` | `tiny-secp256k1`, `secp256k1`, `browserify-sign`, `create-ecdh`, `bitcore-lib-p256` | **GHSA-vjh7-7g9h-fjfh**, **CVE-2024-42459..42461**, **CVE-2024-48948/48949**, **CVE-2025-14505** | Replace with `@noble/curves@2.4.0` + `@scure/bip32` |
| `lodash` | `4.17.20` | `elastos-wallet-js`, `stellar-base`, `js-xdr`, `bitcore-lib-p256` | **CVE-2020-28500**, **CVE-2021-23337**, **CVE-2025-13465**, **CVE-2026-2950** | Drop `elastos-wallet-js` & old `stellar-base` |
| `crypto-js` | `3.1.9-1` | `nanocurrency-web@1.3.0` | **CVE-2023-46233** (PBKDF2-SHA1 weak default / entropy issues) | Drop `nanocurrency-web` (or upgrade to 2.0.0) |
| `browserify-sign` | `4.2.1` | `crypto-browserify@3.12.0` | **CVE-2023-46234** | Replace Browserify with Vite |
| `cipher-base` | `1.0.4` | `create-hash`, `create-hmac`, `browserify-aes`, `browserify-des` | **CVE-2025-9287** | Replace with `@noble/hashes` |
| `sha.js` | `2.4.11` | `create-hash`, `pbkdf2`, `stellar-base` | **CVE-2025-9288** | Replace with `@noble/hashes` |
| `minimist` | `1.2.5` | `detective`, `subarg` (Browserify dev tree) | **CVE-2021-44906** (Prototype Pollution) | Replace Browserify with Vite |

#### D. Test Suite Dependencies (`tests/package.json`)

| Package | Locked | Latest (Dec 2026) | Replacement |
|---|---|---|---|
| `jasmine` | `3.9.0` | `7.0.0` | **Replace** with `vitest@5.x` (native fast Node/browser unit & test-vector runner) |
| `selenium-webdriver` | `3.6.0` | `4.54.0` | **Replace** with `@vitest/browser-playwright@5.1.2` + `playwright` (headless Chromium/Firefox testing against built `bip39-standalone.html`) |

### 2.3 Proposed Modern Replacement Stack & Reproducible Build

- **Cryptographic Core (`@noble` + `@scure` aligned v2.4.x stack — MIT licensed, Cure53 + 2026 audited, zero polyfills):**
  - `@noble/hashes@2.4.0`: `sha256`, `sha512`, `ripemd160`, `keccak_256`, `hmac`, `pbkdf2`, `scrypt`.
  - `@noble/curves@2.4.0`: `secp256k1` + `schnorr` (BIP340) + `ed25519` (SLIP-0010 for Stellar).
  - `@scure/base@2.4.0`: strict `base58`, `base58xrp`, `createBase58check`, `bech32`, `bech32m`, `hex`.
  - `@scure/bip39@2.4.0`: mnemonic generation/validation, NFKD handling, wordlists, PBKDF2-HMAC-SHA512.
  - `@scure/bip32@2.4.0`: BIP32 HD derivation, `xprv`/`xpub`/`yprv`/`zprv` version handling, custom path checks.
  - `@scure/btc-signer@2.4.1`: P2PKH, P2SH-P2WPKH (BIP49), P2WPKH (BIP84), **P2TR Taproot (BIP86)**, P2WSH/P2SH-WSH (BIP141), WIF.
  - Optional helpers: `bip38@3.1.2` (or ~80 lines using `@noble/hashes/scrypt` + WebCrypto/AES), `bip85@1.0.0` (or ~60 lines using `@scure/bip32` + `@noble/hashes/hmac`), `bech32cashaddr@1.0.0` (for BCH CashAddr), `kjua@0.10.0` (or zero-dep SVG QR), `fast-levenshtein@3.0.0`.
- **Reproducible Single-File Build Pipeline:**
  1. Replace `compile.py` + `libs/combined` Browserify build with `vite@8.x` + `vite-plugin-singlefile@2.3.4` configured with deterministic module IDs/asset names, zero external URLs, strict CSP meta injection, and single output `dist/bip39-standalone.html`.
  2. Emit reproducible `dist/SHA256SUMS` and detached GPG signature `dist/bip39-standalone.html.asc` + `dist/SHA256SUMS.asc`, plus GitHub Actions build-provenance attestation (`actions/attest-build-provenance`).
  3. Verify bit-for-bit reproducibility in CI by running two independent `npm ci && npm run build` passes and asserting identical SHA-256 digests.

---

## 3. Coin List Slim-Down & Custom SLIP-44 Coin ID Design

### 3.1 Current Coin Landscape Analysis (205 Entries)

Parsing `var networks = [...]` (`src/js/index.js:2309-3746`) reveals **205** dropdown entries:
- **149** UTXO mainnets and **17** UTXO testnets/regtest driven by 171 definitions in `src/js/bitcoinjs-extensions.js` (3 of which—`gamerscoin`, `zetacoin`, `cryptoescudo`—are dead code).
- **16** EVM chains (`ETH`, `BSC`, `ETC`, plus 13 dead/obscure clones like `MOAC`, `PIRL`, `ELLA`, `MIX`, `MUSIC`, `ESN`, `ERE`, `EXP`, `CLO`, `DXN`, `EWT`, `POA`, `VET`) plus **2** RSK entries (`R-BTC`, `tR-BTC`) sharing virtually identical Keccak address code.
- **4** Cosmos SDK chains (`ATOM`, `RUNE`, `LUNA`, `IOV`), **3** Ripple-alphabet clones (`XRP`, `SWTC`, `CSC`), **2** EOSIO-format chains (`EOS`, `FIO`), and **12** bespoke/single-coin encoders (`BCH`, `SLP`, `TRX`, `HNS`, `XLM`, `NANO`, `NAS`, `ZBC`, `XWC`, `ELA`, `GRS`, `GRS Testnet`).
- **Existing SLIP-44 collisions & bugs found in the 205 list:**
  - `EXCC` collides on coin `0` with `BTC`; `BSC` collides on coin `60` with `ETH`; `LDCN`, `SLS`, `SLM` collide on coin `63`; `CLUB` and `GCR` collide on coin `79`; `CESC` and `SLM Testnet` collide on coin `111` (and `CESC` binds `cannacoin` instead of `cryptoescudo`); `FIRO`/`XZC` (`136`), `CRW` (`72`), and `HUSH` (`197`) are duplicated; `STASH`/`STASH Testnet` leave coin unset (`null`).

### 3.2 Proposed Slim Default List (11 Active Entries)

Keeping **11** actively maintained entries covers the dominant real-world ecosystems while eliminating ~95% of coin definitions and all toxic per-coin npm packages:

| # | Coin Entry | SLIP-44 | Curve / Derivation | Address Formats Supported | Justification |
|---:|---|---:|---|---|---|
| 1 | **BTC - Bitcoin** | `0` | secp256k1 (BIP32/44/49/84/**86**/141) | P2PKH (`1...`), P2SH-P2WPKH (`3...`), P2WPKH (`bc1q...`), **P2TR Taproot (`bc1p...`, BIP86)**, P2WSH/P2SH-P2WSH | Primary purpose of the tool; adds modern Taproot support |
| 2 | **BTC - Bitcoin Testnet** | `1` | secp256k1 (BIP44/49/84/86/141) | `m/n...`, `2...`, `tb1q...`, `tb1p...` | Essential developer/recovery testing network |
| 3 | **BTC - Bitcoin RegTest** | `1` | secp256k1 (BIP44/49/84/86/141) | `m/n...`, `2...`, `bcrt1q...`, `bcrt1p...` | Local deterministic regtest wallet verification |
| 4 | **ETH - Ethereum (EVM Networks)** | `60` | secp256k1 (BIP44 `m/44'/60'/0'/0/i`) | EIP-55 checksummed `0x...` | Covers Ethereum mainnet plus all EVM L1/L2s (Arbitrum, Optimism, Base, Polygon, Avalanche C-Chain, BNB Smart Chain) via one shared derivation |
| 5 | **LTC - Litecoin** | `2` | secp256k1 (BIP44/49/84) | Legacy (`L...`), Nested SegWit (`M...`), Native SegWit (`ltc1q...`), `Ltub`/`xpub` toggle | Long-lived top UTXO chain with active SegWit usage |
| 6 | **DOGE - Dogecoin** | `3` | secp256k1 (BIP44) | Legacy P2PKH (`D...`) | Major active UTXO chain with distinct Base58 version bytes |
| 7 | **BCH - Bitcoin Cash** | `145` | secp256k1 (BIP44) | CashAddr (`bitcoincash:q...`) + Legacy (`1...`) | Major active Bitcoin fork requiring CashAddr encoding |
| 8 | **XRP - Ripple** | `144` | secp256k1 (BIP44) | XRP Base58Check (`r...`) + 64-char hex scalar | Major active payment ledger with non-BTC Base58 alphabet |
| 9 | **XLM - Stellar** | `148` | **Ed25519** SLIP-0010 (`m/44'/148'/i'`) | Ed25519 StrKey (`G...`) / Secret Seed (`S...`) | Active non-secp256k1 reference chain; lightweight with `@noble/curves` |
| 10 | **ATOM - Cosmos Hub** | `118` | secp256k1 (BIP44) | Bech32 `cosmos1...` + Amino `cosmospub1...` | Active Cosmos/IBC ecosystem reference |
| 11 | **TRX - Tron** | `195` | secp256k1 (BIP44) | Base58Check `T...` (`0x41` + Keccak-256[12..32]) | High-usage active chain; trivial 10-line encoder reusing ETH Keccak |

> **Future Optional Addition (`feature` backlog):** **Solana (`SOL`, SLIP-44 `501`)** using SLIP-0010 Ed25519 (`m/44'/501'/i'/0'`) + Base58 encoding from `@noble/curves` and `@scure/base` (zero extra dependencies). All **194** removed entries are catalogued individually in **Appendix A (Section 5)**.

### 3.3 Custom SLIP-44 Coin ID Design

To retain power-user recovery utility after slimming the list from 205 down to 11 coins, add a `Custom (SLIP-44 Coin Type)` option in the Coin selector:

1. **UI & SLIP-44 Reference Link:**
   - Selecting `Custom (SLIP-44 Coin Type)` reveals a numeric input (`#custom-coin-id`, default `0`) beside the Coin dropdown and syncs the BIP44 `coin` path segment (`m/44'/<coin>'/<account>'/<change>/<index>`, plus the BIP32 Coinomi preset).
   - Display a direct reference link: [SLIP-0044 Registered Coin Types](https://github.com/satoshilabs/slips/blob/master/slip-0044.md) (`target="_blank" rel="noopener noreferrer"`).
2. **Strict Validation Rules:**
   - Accept canonical unsigned decimal integers only: `/^(0|[1-9][0-9]*)$/` within `0 <= coin <= 2147483647` (`0x7FFFFFFF`, BIP32 hardened UInt31 max).
   - Reject hex (`0x3c`), floats (`60.5`), signs (`-1`), `>= 2^31`, or blank strings; clear derived keys and display an inline validation error instead of silently clamping or parsing a prefix.
   - Normalize and write back the validated integer before computing paths.
3. **Output Rules & Address Suppression for Arbitrary Coin IDs:**
   - **What CAN be shown safely:**
     - BIP32 Derivation Path (`m/44'/<coin>'/<account>'/<change>/<index>`)
     - BIP32 Root Key (`xprv` / `xpub`) & Account/Derivation Extended Keys (`xprv` / `xpub`)
     - Child Compressed Public Key (33-byte hex) & Uncompressed Public Key (65-byte hex, optional/CSV)
     - Child Raw Private Key (32-byte zero-padded hex)
   - **What MUST NOT be shown by default:**
     - **Address column (`N/A`)**, **WIF private key**, and **BIP49 / BIP84 / BIP86 / BIP141 SegWit tabs** (mark unavailable just like ETH/XRP).
   - **Explicit UI Explanation Banner:** Show an inline info alert when `Custom (SLIP-44)` is active:
     > *"Custom SLIP-44 mode derives standard **secp256k1 BIP32/BIP44 keys only** (`xprv`, `xpub`, hex public/private keys). **Addresses are intentionally omitted** because SLIP-44 only standardizes the `coin_type'` path index—not the target chain's elliptic curve (e.g., Ed25519/BLS), hash function, or address prefix/checksum."*
   - *(Optional advanced toggle: if ever needed for obscure Bitcoin forks, only expose explicit user-supplied `pubKeyHash` / `wif` version bytes or an opt-in "Encode as P2PKH / EVM 0x" checkbox, never defaulting to Bitcoin `1...` prefixes.)*

---

## 4. Other Optimizations

### 4.1 Bundle Size & Load Time

| Component | Current Size | Projected Modern Size | Reduction |
|---|---:|---:|---|
| Crypto & coin bundle (`bip39-libs.js`) | 3,516,730 B | ~110–140 KB (min) / ~40 KB (gzip) | **~96% smaller** (drops `zxcvbn`, `jsrsasign`, `elastos`, `nebulas`, `lodash`, `elliptic`, Node shims) |
| UI JS & CSS (`jquery`, `bootstrap`, `app.css`) | 489,450 B *(+ 390,887 B unused `.map`)* | ~15–20 KB custom CSS + vanilla JS | **~96% smaller** |
| App logic & crypto wrappers (`index.js`, `jsbip39.js`, `sjcl-bip39.js`, `entropy.js`, `bitcoinjs-extensions.js`, `segwit-parameters.js`, `*-util.js`) | 228,153 B | ~35–45 KB clean modular TS/JS | **~82% smaller** |
| 10 BIP39 wordlists (`wordlist_*.js`) | 224,637 B | ~80–110 KB minified ESM (or ~18 KB English-only build) | **~50–92% smaller** |
| **Compiled `bip39-standalone.html`** | **4,556,233 B (~4.56 MB)** | **~240–320 KB (~90 KB gzip)** | **~93–95% smaller** |

- **Load-time gains:** Eliminating 26 blocking `<script>` tags, jQuery 3.2.1 DOM bootstrap, `zxcvbn` dictionary parsing, and 205-entry select DOM construction drops cold parse + startup time from >500 ms to <50 ms, while switching PBKDF2 to WebCrypto `crypto.subtle.deriveBits` (with `@noble/hashes` sync/async fallback when `subtle` is unavailable on restricted `file://` origins) speeds up 2048+ round derivation by 10–30x.

### 4.2 Dead Code & Repository Cruft Removal

- Delete `src/css/bootstrap.css.map` (390.9 KB), legacy pre-v0.4.0 directories (`libs/base-x`, `libs/bitcoinjs-bip38`, `libs/bitcoinjs-lib`, `libs/ethereumjs-util`, `libs/nanocurrency-web`, `libs/stellar-util`), unused `libs.unorm` & `libs.base32` & `libs.jsrsasign` & `libs.BigInteger`, unused network definitions (`gamerscoin`, `zetacoin`, `cryptoescudo`), and 13 `console.log`/`console.warn` debug calls in `src/js/index.js`.
- Fix `hasStrongRandom()` to check `typeof window.crypto?.getRandomValues === "function"` instead of truthiness alone.
- Fix `DOM.rootKey.val(bip32RootKey)` at `src/js/index.js:432` (store base58 string, not `HDNode`).

### 4.3 UI/UX & Security-UX Improvements

- **Taproot (BIP86) tab:** Add `BIP86` (`m/86'/0'/0'/0/i`, `bc1p...` Bech32m) alongside BIP44/49/84 for Bitcoin Mainnet/Testnet/RegTest.
- **Complete Visual Privacy & Secret Lifecycle:** Extend `.visual-privacy` CSS to hide `.csv` output and disable/clear `.qr-container`; add `autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"` to `#phraseSplit` and `#bip85Field`; fix `clearDerivedKeys()` to wipe `#seed`, BIP49/84 account `xprv`/`xpub`, and `#bip85Field`; add an explicit **"Clear All Secrets"** button that zeroes inputs and in-memory variables.
- **Remove Obsolete Presets & Clutter:** Remove MultiBit HD & legacy `blockchain.info` BIP32 presets (retain standard presets like Bitcoin Core / BIP44 generic); add explicit one-click Copy buttons (with clear visual toast, no background clipboard writes without user click); add an explicit CSP `<meta>` tag and `rel="noopener noreferrer"` + HTTPS on all external documentation links.

### 4.4 Accessibility (WCAG 2.1 AA)

Static inspection of `src/index.html` found significant accessibility gaps:
- **0** `aria-*` attributes across **71** interactive form controls; **29** inputs/selects lack an explicit `id` / `<label for>` association (including PBKDF2 select, BIP38 password, rows-to-add, start index, and split-mnemonic label pointing to `for="phrase"` instead of `for="phraseSplit"`!).
- **QR Code modal (`[data-show-qr]`)** triggers solely on `mouseenter`/`mouseleave`/`click` on non-interactive `<span>` elements, making it unusable for keyboard-only and screen-reader users and generating QR canvases with zero `alt`/`aria-label`. Replace with focusable `<button>` triggers, `aria-expanded`, and `Escape` dismissal.
- **Address `<table>`** lacks `<caption>`, `scope="col"` on all 4 `<th>` headers, and accessible state (`aria-pressed`) on column visibility toggles.
- **Contrast & Error Announcements:** Replace orange `#444` floating banner (`.feedback`) with WCAG AA high-contrast alert banner using `role="status"` / `role="alert"` `aria-live="polite"`.

### 4.5 Test Coverage & Continuous Integration (GitHub Actions)

- **Current Gaps in `tests/spec/tests.js` (390 specs):** Requires Selenium 3.6 + Chrome/Firefox Nightly + manual `http.server`; `jasmine.json` glob misses `tests.js`; and **zero** automated tests cover Korean NFC mnemonics, custom PBKDF2 counts (`custom`/`0`/`""`/`2048` + language switches), BIP85 prefix inputs (`0x10`, `1.5`), split-card LCG zero seed, SegWit tabs on non-BTC coins, switching to BCH/TRX after LTC, LTC testnet `Ltub` toggle, rejected-path `showMore`, 31-byte private scalars, or BIP86 Taproot.
- **Proposed Test & CI Architecture:**
  1. **Fast Unit & Official Vector Suite (`vitest`):** Run all BIP39 (all 10 languages including NFC/NFKD), BIP32, BIP44, BIP49, BIP84, BIP86, BIP38, BIP85, SLIP-0010, entropy/debiasing, and regression vectors directly in Node in <2 seconds.
  2. **Built-Artifact Browser E2E (`@vitest/browser-playwright`):** Load the compiled `dist/bip39-standalone.html` via `file://` (and local static server) with network interception asserting **zero external requests**, testing all UI flows.
  3. **GitHub Actions CI (`.github/workflows/ci.yml`):** Run `npm ci`, lint/typecheck, Vitest vectors, Playwright standalone E2E, deterministic rebuild check (`sha256sum` equality across two builds), and `npm audit --audit-level=high` on every push and PR.

### 4.6 Reproducible Release Process, Docs, License & Attribution

- **Reproducible Release Pipeline:** Replace manual `release_process.md` steps with a tagged GitHub Actions workflow (`.github/workflows/release.yml`) or deterministic local script that builds `bip39-standalone.html`, verifies zero network calls, tests the exact artifact bytes, publishes `bip39-standalone.html`, `SHA256SUMS`, detached PGP signature `bip39-standalone.html.asc` + `SHA256SUMS.asc`, and GitHub Artifact Attestations, and updates verification docs so consumers run `gpg --verify bip39-standalone.html.asc bip39-standalone.html` + `sha256sum -c SHA256SUMS`.
- **Docs & README:** Update `readme.md` with Mikey's fork scope, offline SHA-256 + GPG verification instructions, updated supported-coin + custom SLIP-44 documentation, modern `npm run build` / `npm test` commands, and removal of dead `http://bip32.org/` / Twitter `@bip39tool` instructions.
- **License & Attribution:** Retain Ian Coleman's MIT notice (`Copyright (c) 2014-2016 Ian Coleman`) and add fork copyright notice (`Copyright (c) 2026 Mikey (mikeyb)`), credit Pavol Rusnak (`jsbip39`) if any derivative remains, remove SJCL's dual BSD/GPL-2.0 notice once replaced with MIT `@noble/hashes`, and auto-generate a `THIRD-PARTY-LICENSES.txt` notice bundle (MIT / MPL-2.0 / Apache-2.0) during release builds.

---

## 5. Appendix A: Complete Inventory of All 205 Supported Network Entries

| # | Dropdown Name | SLIP-44 ID | Current Network / Encoder | Disposition | Rationale |
|---:|---|---:|---|---|---|
| 1 | AC - Asiacoin | `51` | `libs.bitcoin.networks.asiacoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 2 | ACC - Adcoin | `161` | `libs.bitcoin.networks.adcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 3 | AGM - Argoneum | `421` | `libs.bitcoin.networks.argoneum` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 4 | ARYA - Aryacoin | `357` | `libs.bitcoin.networks.aryacoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 5 | ATOM - Cosmos Hub | `118` | `libs.bitcoin.networks.bitcoin` | **Keep** | Major active Cosmos SDK Bech32 reference (coin 118) |
| 6 | AUR - Auroracoin | `85` | `libs.bitcoin.networks.auroracoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 7 | AXE - Axe | `4242` | `libs.bitcoin.networks.axe` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 8 | ANON - ANON | `220` | `libs.bitcoin.networks.anon` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 9 | BOLI - Bolivarcoin | `278` | `libs.bitcoin.networks.bolivarcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 10 | BCA - Bitcoin Atom | `185` | `libs.bitcoin.networks.atom` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 11 | BCH - Bitcoin Cash | `145` | `none` | **Keep** | Active UTXO chain (coin 145; CashAddr + Legacy) |
| 12 | BEET - Beetlecoin | `800` | `libs.bitcoin.networks.beetlecoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 13 | BELA - Belacoin | `73` | `libs.bitcoin.networks.belacoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 14 | BLK - BlackCoin | `10` | `libs.bitcoin.networks.blackcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 15 | BND - Blocknode | `2941` | `libs.bitcoin.networks.blocknode` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 16 | tBND - Blocknode Testnet | `1` | `libs.bitcoin.networks.blocknode_testnet` | **Remove** | Altcoin testnet; covered by custom SLIP-44 coin ID (coin 1) or dedicated testnet tooling |
| 17 | BRIT - Britcoin | `70` | `libs.bitcoin.networks.britcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 18 | BSD - Bitsend | `91` | `libs.bitcoin.networks.bitsend` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 19 | BST - BlockStamp | `254` | `libs.bitcoin.networks.blockstamp` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 20 | BTA - Bata | `89` | `libs.bitcoin.networks.bata` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 21 | BTC - Bitcoin | `0` | `libs.bitcoin.networks.bitcoin` | **Keep** | Primary Bitcoin mainnet (Legacy, P2SH-SegWit, Bech32, plus planned Taproot/BIP86) |
| 22 | BTC - Bitcoin RegTest | `1` | `libs.bitcoin.networks.regtest` | **Keep** | Local Bitcoin development/testing (coin 1) |
| 23 | BTC - Bitcoin Testnet | `1` | `libs.bitcoin.networks.testnet` | **Keep** | Primary Bitcoin testnet reference (coin 1) |
| 24 | BITG - Bitcoin Green | `222` | `libs.bitcoin.networks.bitcoingreen` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 25 | BTCP - Bitcoin Private | `183` | `libs.bitcoin.networks.bitcoinprivate` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 26 | BTCPt - Bitcoin Private Testnet | `1` | `libs.bitcoin.networks.bitcoinprivatetestnet` | **Remove** | Altcoin testnet; covered by custom SLIP-44 coin ID (coin 1) or dedicated testnet tooling |
| 27 | BSC - Binance Smart Chain | `60` | `libs.bitcoin.networks.bitcoin` | **Remove (Fold to ETH / EVM)** | Identical coin 60 EVM address derivation; covered by ETH (EVM) |
| 28 | BSV - BitcoinSV | `236` | `libs.bitcoin.networks.bitcoinsv` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 29 | BTCZ - Bitcoinz | `177` | `libs.bitcoin.networks.bitcoinz` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 30 | BTDX - BitCloud | `218` | `libs.bitcoin.networks.bitcloud` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 31 | BTG - Bitcoin Gold | `156` | `libs.bitcoin.networks.bgold` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 32 | BTX - Bitcore | `160` | `libs.bitcoin.networks.bitcore` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 33 | CCN - Cannacoin | `19` | `libs.bitcoin.networks.cannacoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 34 | CESC - Cryptoescudo | `111` | `libs.bitcoin.networks.cannacoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 35 | CDN - Canadaecoin | `34` | `libs.bitcoin.networks.canadaecoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 36 | CLAM - Clams | `23` | `libs.bitcoin.networks.clam` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 37 | CLO - Callisto | `820` | `libs.bitcoin.networks.bitcoin` | **Remove (Fold to ETH / EVM)** | Obsolete/niche EVM clone with identical keccak 0x derivation; custom SLIP-44 covers non-60 IDs |
| 38 | CLUB - Clubcoin | `79` | `libs.bitcoin.networks.clubcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 39 | CMP - Compcoin | `71` | `libs.bitcoin.networks.compcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 40 | CPU - CPUchain | `363` | `libs.bitcoin.networks.cpuchain` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 41 | CRAVE - Crave | `186` | `libs.bitcoin.networks.crave` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 42 | CRP - CranePay | `2304` | `libs.bitcoin.networks.cranepay` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 43 | CRW - Crown (Legacy) | `72` | `libs.bitcoin.networks.crown` | **Remove** | Rebranded/legacy duplicate or abandoned UTXO fork |
| 44 | CRW - Crown | `72` | `libs.bitcoin.networks.crown` | **Remove** | Rebranded/legacy duplicate or abandoned UTXO fork |
| 45 | CSC - CasinoCoin | `359` | `libs.bitcoin.networks.bitcoin` | **Remove** | Low-activity XRP alphabet clone; removes jingtum-util.js / casinocoin-util.js |
| 46 | DASH - Dash | `5` | `libs.bitcoin.networks.dash` | **Remove** | Niche/legacy UTXO chain (e.g. ZEC tool only shows legacy t-addr, not shielded/unified); custom SLIP-44 provides raw keys |
| 47 | DASH - Dash Testnet | `1` | `libs.bitcoin.networks.dashtn` | **Remove** | Altcoin testnet; covered by custom SLIP-44 coin ID (coin 1) or dedicated testnet tooling |
| 48 | DFC - Defcoin | `1337` | `libs.bitcoin.networks.defcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 49 | DGB - Digibyte | `20` | `libs.bitcoin.networks.digibyte` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 50 | DGC - Digitalcoin | `18` | `libs.bitcoin.networks.digitalcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 51 | DIVI - DIVI | `301` | `libs.bitcoin.networks.divi` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 52 | DIVI - DIVI Testnet | `1` | `libs.bitcoin.networks.divitestnet` | **Remove** | Altcoin testnet; covered by custom SLIP-44 coin ID (coin 1) or dedicated testnet tooling |
| 53 | DMD - Diamond | `152` | `libs.bitcoin.networks.diamond` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 54 | DNR - Denarius | `116` | `libs.bitcoin.networks.denarius` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 55 | DOGE - Dogecoin | `3` | `libs.bitcoin.networks.dogecoin` | **Keep** | Major active UTXO chain (coin 3; Legacy P2PKH) |
| 56 | DOGEt - Dogecoin Testnet | `1` | `libs.bitcoin.networks.dogecointestnet` | **Remove** | Altcoin testnet; covered by custom SLIP-44 coin ID (coin 1) or dedicated testnet tooling |
| 57 | DXN - DEXON | `237` | `libs.bitcoin.networks.bitcoin` | **Remove (Fold to ETH / EVM)** | Obsolete/niche EVM clone with identical keccak 0x derivation; custom SLIP-44 covers non-60 IDs |
| 58 | ECN - Ecoin | `115` | `libs.bitcoin.networks.ecoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 59 | EDRC - Edrcoin | `56` | `libs.bitcoin.networks.edrcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 60 | EFL - Egulden | `78` | `libs.bitcoin.networks.egulden` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 61 | ELA - Elastos | `2305` | `libs.bitcoin.networks.elastos` | **Remove** | Requires bespoke/unmaintained per-coin bundle code (elastos-wallet-js, nebulas/axios, handshake-util, groestlcoinjs-lib, nanocurrency-web, bchaddrjs-slp, xwc-util) |
| 62 | ELLA - Ellaism | `163` | `libs.bitcoin.networks.bitcoin` | **Remove (Fold to ETH / EVM)** | Obsolete/niche EVM clone with identical keccak 0x derivation; custom SLIP-44 covers non-60 IDs |
| 63 | EMC2 - Einsteinium | `41` | `libs.bitcoin.networks.einsteinium` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 64 | ERC - Europecoin | `151` | `libs.bitcoin.networks.europecoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 65 | EOS - EOSIO | `194` | `libs.bitcoin.networks.bitcoin` | **Remove** | Legacy EOS-style pubkey encoder; removes eos-util.js / fio-util.js |
| 66 | ERE - EtherCore | `466` | `libs.bitcoin.networks.bitcoin` | **Remove (Fold to ETH / EVM)** | Obsolete/niche EVM clone with identical keccak 0x derivation; custom SLIP-44 covers non-60 IDs |
| 67 | ESN - Ethersocial Network | `31102` | `libs.bitcoin.networks.bitcoin` | **Remove (Fold to ETH / EVM)** | Obsolete/niche EVM clone with identical keccak 0x derivation; custom SLIP-44 covers non-60 IDs |
| 68 | ETC - Ethereum Classic | `61` | `libs.bitcoin.networks.bitcoin` | **Remove (Fold to ETH / EVM)** | Obsolete/niche EVM clone with identical keccak 0x derivation; custom SLIP-44 covers non-60 IDs |
| 69 | ETH - Ethereum | `60` | `libs.bitcoin.networks.bitcoin` | **Keep** | Primary EVM chain (coin 60); covers ETH + all EVM L1/L2 networks |
| 70 | EWT - EnergyWeb | `246` | `libs.bitcoin.networks.bitcoin` | **Remove (Fold to ETH / EVM)** | Obsolete/niche EVM clone with identical keccak 0x derivation; custom SLIP-44 covers non-60 IDs |
| 71 | EXCL - Exclusivecoin | `190` | `libs.bitcoin.networks.exclusivecoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 72 | EXCC - ExchangeCoin | `0` | `libs.bitcoin.networks.exchangecoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 73 | EXP - Expanse | `40` | `libs.bitcoin.networks.bitcoin` | **Remove (Fold to ETH / EVM)** | Obsolete/niche EVM clone with identical keccak 0x derivation; custom SLIP-44 covers non-60 IDs |
| 74 | FIO - Foundation for Interwallet Operability | `235` | `libs.bitcoin.networks.bitcoin` | **Remove** | Legacy EOS-style pubkey encoder; removes eos-util.js / fio-util.js |
| 75 | FIRO - Firo (Zcoin rebrand) | `136` | `libs.bitcoin.networks.firo` | **Remove** | Rebranded/legacy duplicate or abandoned UTXO fork |
| 76 | FIX - FIX | `336` | `libs.bitcoin.networks.fix` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 77 | FIX - FIX Testnet | `1` | `libs.bitcoin.networks.fixtestnet` | **Remove** | Altcoin testnet; covered by custom SLIP-44 coin ID (coin 1) or dedicated testnet tooling |
| 78 | FJC - Fujicoin | `75` | `libs.bitcoin.networks.fujicoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 79 | FLASH - Flashcoin | `120` | `libs.bitcoin.networks.flashcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 80 | FRST - Firstcoin | `167` | `libs.bitcoin.networks.firstcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 81 | FTC - Feathercoin | `8` | `libs.bitcoin.networks.feathercoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 82 | GAME - GameCredits | `101` | `libs.bitcoin.networks.game` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 83 | GBX - Gobyte | `176` | `libs.bitcoin.networks.gobyte` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 84 | GCR - GCRCoin | `79` | `libs.bitcoin.networks.gcr` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 85 | GRC - Gridcoin | `84` | `libs.bitcoin.networks.gridcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 86 | GRS - Groestlcoin | `17` | `libs.bitcoin.networks.groestlcoin` | **Remove** | Requires bespoke/unmaintained per-coin bundle code (elastos-wallet-js, nebulas/axios, handshake-util, groestlcoinjs-lib, nanocurrency-web, bchaddrjs-slp, xwc-util) |
| 87 | GRS - Groestlcoin Testnet | `1` | `libs.bitcoin.networks.groestlcointestnet` | **Remove** | Altcoin testnet; covered by custom SLIP-44 coin ID (coin 1) or dedicated testnet tooling |
| 88 | HNS - Handshake | `5353` | `none` | **Remove** | Requires bespoke/unmaintained per-coin bundle code (elastos-wallet-js, nebulas/axios, handshake-util, groestlcoinjs-lib, nanocurrency-web, bchaddrjs-slp, xwc-util) |
| 89 | HNC - Helleniccoin | `168` | `libs.bitcoin.networks.helleniccoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 90 | HUSH - Hush (Legacy) | `197` | `libs.bitcoin.networks.hush` | **Remove** | Rebranded/legacy duplicate or abandoned UTXO fork |
| 91 | HUSH - Hush3 | `197` | `libs.bitcoin.networks.hush3` | **Remove** | Rebranded/legacy duplicate or abandoned UTXO fork |
| 92 | INSN - Insane | `68` | `libs.bitcoin.networks.insane` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 93 | IOP - Iop | `66` | `libs.bitcoin.networks.iop` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 94 | IOV - Starname | `234` | `libs.bitcoin.networks.bitcoin` | **Remove** | Cosmos SDK chain (LUNA/IOV legacy, RUNE niche); ATOM covers Bech32 + custom ID covers coin type |
| 95 | IXC - Ixcoin | `86` | `libs.bitcoin.networks.ixcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 96 | JBS - Jumbucks | `26` | `libs.bitcoin.networks.jumbucks` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 97 | KMD - Komodo | `141` | `libs.bitcoin.networks.komodo` | **Remove** | Niche/legacy UTXO chain (e.g. ZEC tool only shows legacy t-addr, not shielded/unified); custom SLIP-44 provides raw keys |
| 98 | KOBO - Kobocoin | `196` | `libs.bitcoin.networks.kobocoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 99 | LBC - Library Credits | `140` | `libs.bitcoin.networks.lbry` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 100 | LCC - Litecoincash | `192` | `libs.bitcoin.networks.litecoincash` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 101 | LDCN - Landcoin | `63` | `libs.bitcoin.networks.landcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 102 | LINX - Linx | `114` | `libs.bitcoin.networks.linx` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 103 | LKR - Lkrcoin | `557` | `libs.bitcoin.networks.lkrcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 104 | LTC - Litecoin | `2` | `libs.bitcoin.networks.litecoin` | **Keep** | Major active UTXO chain (coin 2; Legacy + SegWit) |
| 105 | LTCt - Litecoin Testnet | `1` | `libs.bitcoin.networks.litecointestnet` | **Remove** | Altcoin testnet; covered by custom SLIP-44 coin ID (coin 1) or dedicated testnet tooling |
| 106 | LTZ - LitecoinZ | `221` | `libs.bitcoin.networks.litecoinz` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 107 | LUNA - Terra | `330` | `libs.bitcoin.networks.bitcoin` | **Remove** | Cosmos SDK chain (LUNA/IOV legacy, RUNE niche); ATOM covers Bech32 + custom ID covers coin type |
| 108 | LYNX - Lynx | `191` | `libs.bitcoin.networks.lynx` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 109 | MAZA - Maza | `13` | `libs.bitcoin.networks.maza` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 110 | MEC - Megacoin | `217` | `libs.bitcoin.networks.megacoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 111 | MIX - MIX | `76` | `libs.bitcoin.networks.bitcoin` | **Remove (Fold to ETH / EVM)** | Obsolete/niche EVM clone with identical keccak 0x derivation; custom SLIP-44 covers non-60 IDs |
| 112 | MNX - Minexcoin | `182` | `libs.bitcoin.networks.minexcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 113 | MONA - Monacoin | `22` | `libs.bitcoin.networks.monacoin` | **Remove** | Niche/legacy UTXO chain (e.g. ZEC tool only shows legacy t-addr, not shielded/unified); custom SLIP-44 provides raw keys |
| 114 | MONK - Monkey Project | `214` | `libs.bitcoin.networks.monkeyproject` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 115 | MOAC - MOAC | `314` | `libs.bitcoin.networks.bitcoin` | **Remove (Fold to ETH / EVM)** | Obsolete/niche EVM clone with identical keccak 0x derivation; custom SLIP-44 covers non-60 IDs |
| 116 | MUSIC - Musicoin | `184` | `libs.bitcoin.networks.bitcoin` | **Remove (Fold to ETH / EVM)** | Obsolete/niche EVM clone with identical keccak 0x derivation; custom SLIP-44 covers non-60 IDs |
| 117 | NANO - Nano | `165` | `network = libs.nanoUtil.dummyNetwork` | **Remove** | Requires bespoke/unmaintained per-coin bundle code (elastos-wallet-js, nebulas/axios, handshake-util, groestlcoinjs-lib, nanocurrency-web, bchaddrjs-slp, xwc-util) |
| 118 | NAV - Navcoin | `130` | `libs.bitcoin.networks.navcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 119 | NAS - Nebulas | `2718` | `libs.bitcoin.networks.bitcoin` | **Remove** | Requires bespoke/unmaintained per-coin bundle code (elastos-wallet-js, nebulas/axios, handshake-util, groestlcoinjs-lib, nanocurrency-web, bchaddrjs-slp, xwc-util) |
| 120 | NEBL - Neblio | `146` | `libs.bitcoin.networks.neblio` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 121 | NEOS - Neoscoin | `25` | `libs.bitcoin.networks.neoscoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 122 | NIX - NIX Platform | `400` | `libs.bitcoin.networks.nix` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 123 | NLG - Gulden | `87` | `libs.bitcoin.networks.gulden` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 124 | NMC - Namecoin | `7` | `libs.bitcoin.networks.namecoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 125 | NRG - Energi | `204` | `libs.bitcoin.networks.energi` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 126 | NRO - Neurocoin | `110` | `libs.bitcoin.networks.neurocoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 127 | NSR - Nushares | `11` | `libs.bitcoin.networks.nushares` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 128 | NYC - Newyorkc | `179` | `libs.bitcoin.networks.newyorkc` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 129 | NVC - Novacoin | `50` | `libs.bitcoin.networks.novacoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 130 | OK - Okcash | `69` | `libs.bitcoin.networks.okcash` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 131 | OMNI - Omnicore | `200` | `libs.bitcoin.networks.omnicore` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 132 | ONION - DeepOnion | `305` | `libs.bitcoin.networks.deeponion` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 133 | ONX - Onixcoin | `174` | `libs.bitcoin.networks.onixcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 134 | PART - Particl | `44` | `libs.bitcoin.networks.particl` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 135 | PHR - Phore | `444` | `libs.bitcoin.networks.phore` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 136 | PINK - Pinkcoin | `117` | `libs.bitcoin.networks.pinkcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 137 | PIRL - Pirl | `164` | `libs.bitcoin.networks.bitcoin` | **Remove (Fold to ETH / EVM)** | Obsolete/niche EVM clone with identical keccak 0x derivation; custom SLIP-44 covers non-60 IDs |
| 138 | PIVX - PIVX | `119` | `libs.bitcoin.networks.pivx` | **Remove** | Niche/legacy UTXO chain (e.g. ZEC tool only shows legacy t-addr, not shielded/unified); custom SLIP-44 provides raw keys |
| 139 | PIVX - PIVX Testnet | `1` | `libs.bitcoin.networks.pivxtestnet` | **Remove** | Altcoin testnet; covered by custom SLIP-44 coin ID (coin 1) or dedicated testnet tooling |
| 140 | POA - Poa | `178` | `libs.bitcoin.networks.bitcoin` | **Remove (Fold to ETH / EVM)** | Obsolete/niche EVM clone with identical keccak 0x derivation; custom SLIP-44 covers non-60 IDs |
| 141 | POSW - POSWcoin | `47` | `libs.bitcoin.networks.poswcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 142 | POT - Potcoin | `81` | `libs.bitcoin.networks.potcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 143 | PPC - Peercoin | `6` | `libs.bitcoin.networks.peercoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 144 | PRJ - ProjectCoin | `533` | `libs.bitcoin.networks.projectcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 145 | PSB - Pesobit | `62` | `libs.bitcoin.networks.pesobit` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 146 | PUT - Putincoin | `122` | `libs.bitcoin.networks.putincoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 147 | RPD - Rapids | `320` | `libs.bitcoin.networks.rapids` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 148 | RVN - Ravencoin | `175` | `libs.bitcoin.networks.ravencoin` | **Remove** | Niche/legacy UTXO chain (e.g. ZEC tool only shows legacy t-addr, not shielded/unified); custom SLIP-44 provides raw keys |
| 149 | R-BTC - RSK | `137` | `libs.bitcoin.networks.rsk` | **Remove (Fold to ETH / EVM)** | Rootstock EVM-compatible chain (EIP-1191 checksum); use ETH + custom SLIP-44 ID (137/37310) |
| 150 | tR-BTC - RSK Testnet | `37310` | `libs.bitcoin.networks.rsktestnet` | **Remove (Fold to ETH / EVM)** | Rootstock EVM-compatible chain (EIP-1191 checksum); use ETH + custom SLIP-44 ID (137/37310) |
| 151 | RBY - Rubycoin | `16` | `libs.bitcoin.networks.rubycoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 152 | RDD - Reddcoin | `4` | `libs.bitcoin.networks.reddcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 153 | RITO - Ritocoin | `19169` | `libs.bitcoin.networks.ritocoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 154 | RUNE - THORChain | `931` | `libs.bitcoin.networks.bitcoin` | **Remove** | Cosmos SDK chain (LUNA/IOV legacy, RUNE niche); ATOM covers Bech32 + custom ID covers coin type |
| 155 | RVR - RevolutionVR | `129` | `libs.bitcoin.networks.revolutionvr` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 156 | SAFE - Safecoin | `19165` | `libs.bitcoin.networks.safecoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 157 | SCRIBE - Scribe | `545` | `libs.bitcoin.networks.scribe` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 158 | SLS - Salus | `63` | `libs.bitcoin.networks.salus` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 159 | SDC - ShadowCash | `35` | `libs.bitcoin.networks.shadow` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 160 | SDC - ShadowCash Testnet | `1` | `libs.bitcoin.networks.shadowtn` | **Remove** | Altcoin testnet; covered by custom SLIP-44 coin ID (coin 1) or dedicated testnet tooling |
| 161 | SLM - Slimcoin | `63` | `libs.bitcoin.networks.slimcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 162 | SLM - Slimcoin Testnet | `111` | `libs.bitcoin.networks.slimcointn` | **Remove** | Altcoin testnet; covered by custom SLIP-44 coin ID (coin 1) or dedicated testnet tooling |
| 163 | SLP - Simple Ledger Protocol | `245` | `none` | **Remove** | Requires bespoke/unmaintained per-coin bundle code (elastos-wallet-js, nebulas/axios, handshake-util, groestlcoinjs-lib, nanocurrency-web, bchaddrjs-slp, xwc-util) |
| 164 | SLR - Solarcoin | `58` | `libs.bitcoin.networks.solarcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 165 | SMLY - Smileycoin | `59` | `libs.bitcoin.networks.smileycoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 166 | STASH - Stash | unset (`null`) | `libs.bitcoin.networks.stash` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 167 | STASH - Stash Testnet | unset (`null`) | `libs.bitcoin.networks.stashtn` | **Remove** | Altcoin testnet; covered by custom SLIP-44 coin ID (coin 1) or dedicated testnet tooling |
| 168 | STRAT - Stratis | `105` | `libs.bitcoin.networks.stratis` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 169 | SUGAR - Sugarchain | `408` | `libs.bitcoin.networks.sugarchain` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 170 | TUGAR - Sugarchain Testnet | `408` | `libs.bitcoin.networks.sugarchaintestnet` | **Remove** | Altcoin testnet; covered by custom SLIP-44 coin ID (coin 1) or dedicated testnet tooling |
| 171 | SWTC - Jingtum | `315` | `libs.bitcoin.networks.bitcoin` | **Remove** | Low-activity XRP alphabet clone; removes jingtum-util.js / casinocoin-util.js |
| 172 | TSTRAT - Stratis Testnet | `105` | `libs.bitcoin.networks.stratistest` | **Remove** | Altcoin testnet; covered by custom SLIP-44 coin ID (coin 1) or dedicated testnet tooling |
| 173 | SYS - Syscoin | `57` | `libs.bitcoin.networks.syscoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 174 | THC - Hempcoin | `113` | `libs.bitcoin.networks.hempcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 175 | THT - Thought | `1618` | `libs.bitcoin.networks.thought` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 176 | TOA - Toa | `159` | `libs.bitcoin.networks.toa` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 177 | TRX - Tron | `195` | `none` | **Keep** | Major active Keccak Base58Check chain (coin 195) |
| 178 | TWINS - TWINS | `970` | `libs.bitcoin.networks.twins` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 179 | TWINS - TWINS Testnet | `1` | `libs.bitcoin.networks.twinstestnet` | **Remove** | Altcoin testnet; covered by custom SLIP-44 coin ID (coin 1) or dedicated testnet tooling |
| 180 | USC - Ultimatesecurecash | `112` | `libs.bitcoin.networks.ultimatesecurecash` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 181 | USNBT - NuBits | `12` | `libs.bitcoin.networks.nubits` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 182 | UNO - Unobtanium | `92` | `libs.bitcoin.networks.unobtanium` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 183 | VASH - Vpncoin | `33` | `libs.bitcoin.networks.vpncoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 184 | VET - VeChain | `818` | `libs.bitcoin.networks.bitcoin` | **Remove (Fold to ETH / EVM)** | Obsolete/niche EVM clone with identical keccak 0x derivation; custom SLIP-44 covers non-60 IDs |
| 185 | VIA - Viacoin | `14` | `libs.bitcoin.networks.viacoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 186 | VIA - Viacoin Testnet | `1` | `libs.bitcoin.networks.viacointestnet` | **Remove** | Altcoin testnet; covered by custom SLIP-44 coin ID (coin 1) or dedicated testnet tooling |
| 187 | VIVO - Vivo | `166` | `libs.bitcoin.networks.vivo` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 188 | VTC - Vertcoin | `28` | `libs.bitcoin.networks.vertcoin` | **Remove** | Niche/legacy UTXO chain (e.g. ZEC tool only shows legacy t-addr, not shielded/unified); custom SLIP-44 provides raw keys |
| 189 | WGR - Wagerr | `7825266` | `libs.bitcoin.networks.wagerr` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 190 | WC - Wincoin | `181` | `libs.bitcoin.networks.wincoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 191 | XAX - Artax | `219` | `libs.bitcoin.networks.artax` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 192 | XBC - Bitcoinplus | `65` | `libs.bitcoin.networks.bitcoinplus` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 193 | XLM - Stellar | `148` | `libs.stellarUtil.dummyNetwork` | **Keep** | Major active SLIP-0010 Ed25519 chain (coin 148; StrKey) |
| 194 | XMY - Myriadcoin | `90` | `libs.bitcoin.networks.myriadcoin` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 195 | XRP - Ripple | `144` | `libs.bitcoin.networks.bitcoin` | **Keep** | Major active ledger (coin 144; native Base58Check) |
| 196 | XVC - Vcash | `127` | `libs.bitcoin.networks.vcash` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 197 | XVG - Verge | `77` | `libs.bitcoin.networks.verge` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 198 | XUEZ - Xuez | `225` | `libs.bitcoin.networks.xuez` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 199 | XWCC - Whitecoin Classic | `155` | `libs.bitcoin.networks.whitecoin` | **Remove** | Rebranded/legacy duplicate or abandoned UTXO fork |
| 200 | XZC - Zcoin (rebranded to Firo) | `136` | `libs.bitcoin.networks.zcoin` | **Remove** | Rebranded/legacy duplicate or abandoned UTXO fork |
| 201 | ZBC - ZooBlockchain | `883` | `libs.bitcoin.networks.zoobc` | **Remove** | Requires bespoke/unmaintained per-coin bundle code (elastos-wallet-js, nebulas/axios, handshake-util, groestlcoinjs-lib, nanocurrency-web, bchaddrjs-slp, xwc-util) |
| 202 | ZCL - Zclassic | `147` | `libs.bitcoin.networks.zclassic` | **Remove** | Abandoned/obscure UTXO fork; drops network table from bitcoinjs-extensions.js (custom SLIP-44 covers HD keys) |
| 203 | ZEC - Zcash | `133` | `libs.bitcoin.networks.zcash` | **Remove** | Niche/legacy UTXO chain (e.g. ZEC tool only shows legacy t-addr, not shielded/unified); custom SLIP-44 provides raw keys |
| 204 | ZEN - Horizen | `121` | `libs.bitcoin.networks.zencash` | **Remove** | Niche/legacy UTXO chain (e.g. ZEC tool only shows legacy t-addr, not shielded/unified); custom SLIP-44 provides raw keys |
| 205 | XWC - Whitecoin | `559` | `libs.bitcoin.networks.bitcoin` | **Remove** | Requires bespoke/unmaintained per-coin bundle code (elastos-wallet-js, nebulas/axios, handshake-util, groestlcoinjs-lib, nanocurrency-web, bchaddrjs-slp, xwc-util) |
