# Findings Detail (High and Medium Confirmed Findings)

- **Source Ref:** `master` @ `f9de333556be55c44da58aeea4980a0dd10c9c5e`
- **Execution Policy:** `sandboxed-source-and-local-only` (offline Node v22.23.5, `python3`, and headless Chrome harnesses; dummy fixtures only)
- **Included Findings:** 12 (5 High, 7 Medium; 0 Critical)
- **Low Findings:** See `audit/REPORT.md` and `audit/findings.json` for the 5 confirmed Low findings.

## Index

1. **[HIGH]** `bip39.pbkdf2.unvalidated-iteration-count` — Unvalidated custom PBKDF2 rounds silently become 1 or 1000 iterations
2. **[HIGH]** `coin-encoder/elastos-address-not-bound-to-account` — Elastos rows keep the account-0 address when the BIP44 account changes
3. **[HIGH]** `coin-encoder/segwit-replaces-coin-address` — Segwit encoding replaces coin-specific addresses for coins that borrow Bitcoin network parameters
4. **[HIGH]** `dev_env_setup.sh:unverified-remote-exec` — VM setup script executes remote installers with no digest check
5. **[HIGH]** `src/js/index.js:calcBip85:parseInt-prefix` — BIP85 index and byte length accept a numeric prefix and derive a different child
6. **[MEDIUM]** `bip39.mnemonic.membership-before-nfkd` — NFC Korean mnemonics are rejected against the English wordlist
7. **[MEDIUM]** `coin-encoder/base58-priv-slice-non-wif` — Ripple, Jingtum, and CasinoCoin private-key converters slice BIP38 ciphertext into a different scalar
8. **[MEDIUM]** `coin-encoder/unbound-network-version` — BCH, SLP, Handshake, and Tron keep the previously selected network
9. **[MEDIUM]** `release_process.md:signature-omits-standalone-artifact` — Release signature does not bind bip39-standalone.html
10. **[MEDIUM]** `src/js/index.js:calcAddressForELA.bip32-path-label` — Elastos rows label BIP44 keys with the active BIP32 path
11. **[MEDIUM]** `src/js/index.js:calcForDerivationPath:stale-bip32ExtendedKey` — A rejected derivation path still supplies keys when more address rows are generated
12. **[MEDIUM]** `src/js/index.js:litecoinUseLtubChanged.testnet` — Litecoin testnet prefix checkbox switches the network to mainnet

---

## 1. [HIGH] Unvalidated custom PBKDF2 rounds silently become 1 or 1000 iterations

- **Fingerprint:** `bip39.pbkdf2.unvalidated-iteration-count`
- **Verdict:** `confirmed`
- **Overall Severity:** `high`
- **Likelihood:** `medium` — The control is on the page under Show entropy details. Choosing Custom and clearing the field, entering 0, or then using a mnemonic language that has not been constructed yet is ordinary use of that control and changes the seed. Preset numeric options and an English-only positive custom integer still derive at the count stored in the global.
- **Impact:** `high` — The page shows a seed and addresses for 1 or 1000 iterations while the field still shows the operator's count. Funds sent to those addresses cannot be recovered with the recorded count or with a standard 2048-iteration BIP39 wallet. When the custom field was 2048, the incompatibility banner stays hidden because it is not recomputed after the constructor overwrite.
- **Confidence:** `high` — The repository's Mnemonic.toSeed and sjcl.misc.pbkdf2 were executed in a network-disabled sandbox. HMAC call counts and full hex seeds matched Node crypto.pbkdf2Sync SHA-512 for 1, 1000, 2048, 4096, and 5000 iterations, including the constructor overwrite from 5000 and from 2048 to the string custom.

### Description & Root Cause

The iteration count used for BIP39 seed stretching is the global PBKDF2_ROUNDS string taken from the entropy-panel select or its custom field and passed straight into sjcl.misc.pbkdf2. The library replaces a falsy count with 1000 and then loops while i < count, so an empty custom field, numeric 0, null, or undefined performs 1000 HMAC-SHA512 iterations, while the strings custom and 0 perform the initial HMAC once and skip the loop. Mnemonic's constructor writes the select's current value back into that same global the first time a language is constructed. English is constructed at page load, so a positive custom integer still stretches correctly for English-only use. After Custom is selected, the first uncached language replaces a count such as 5000 or 2048 with the string custom, and toSeed then performs one iteration while the custom field still shows the entered number. The incompatibility banner is updated only in pbkdf2RoundsChanged, before that constructor runs, and it uses loose equality with 2048, so after that overwrite a custom field of 2048 leaves the banner hidden while the seed is the one-iteration seed. Preset 2048 still matches the published BIP39 test vector. Selecting Custom does not change an English-only positive integer. An empty custom field yields the 1000-iteration seed and the string 0 yields the 1-iteration seed. The page derives addresses from the seed toSeed actually returns.

- **Root Cause:** PBKDF2_ROUNDS is an unparsed DOM string. sjcl.misc.pbkdf2 does count = count || 1000 and then loops with i < count, so "", 0, null, and undefined become 1000 iterations while "custom" and "0" become 1 iteration. Mnemonic() assigns PBKDF2_ROUNDS from .pbkdf2-rounds, whose value is the literal "custom" whenever that option is selected, and phraseChanged constructs that Mnemonic before toSeed.
- **Intended Behavior:** Seed derivation uses a validated positive integer iteration count equal to the value shown in the rounds control. The BIP39 default is 2048. A blank, zero, negative, or non-numeric count is rejected and does not change the displayed seed. Constructing a mnemonic helper for another language keeps the count the operator entered.

### Ordered Source Trace

1. `[entrypoint]` `src/index.html:133` (`select.pbkdf2-rounds`) — The rounds select lives in the entropy panel and offers numeric presets plus a Custom option whose value is the string custom. The companion number input defaults to 1 and can be cleared.
2. `[propagation]` `src/js/index.js:354` (`pbkdf2RoundsChanged`) — Choosing Custom copies the custom input string into the global PBKDF2_ROUNDS. Clearing the input stores an empty string. The incompatibility banner is updated only here, then phraseChanged runs.
3. `[propagation]` `src/js/index.js:1783` (`setMnemonicLanguage`) — phraseChanged calls setMnemonicLanguage before deriving a seed. The first use of a language that is not yet cached constructs a new Mnemonic. English is already present from the startup cache.
4. `[propagation]` `src/js/jsbip39.js:33` (`Mnemonic`) — The constructor unconditionally assigns PBKDF2_ROUNDS from the select. When Custom is selected that assignment replaces a numeric custom count with the string custom.
5. `[propagation]` `src/js/jsbip39.js:149` (`Mnemonic.toSeed`) — toSeed NFKD-normalizes the mnemonic and the mnemonic-prefixed passphrase, then passes the current global PBKDF2_ROUNDS through as the PBKDF2 count.
6. `[sink]` `src/js/sjcl-bip39.js:806` (`sjcl.misc.pbkdf2`) — count = count || 1000 replaces a falsy count with 1000. Line 808 then evaluates count < 0 and, for a negative count, throws before any HMAC; the call omits new, so the thrown value is undefined. The loop at line 828 is for (i = 1; i < count; i++). Strings that coerce to NaN or to a number no greater than 1, including custom, 0, 00, and abc, keep the initial HMAC and skip that loop. Strings that coerce to a larger number enter it, so 2048 runs 2048 HMACs and 1.5 runs 2.

### Supporting Evidence

- `src/js/jsbip39.js:33` — Mnemonic construction reads .pbkdf2-rounds with .val() and writes that string into the global used by every later toSeed call.
- `src/js/jsbip39.js:149` — toSeed passes PBKDF2_ROUNDS to sjcl.misc.pbkdf2 without parsing it as an integer.
- `src/js/sjcl-bip39.js:806` — A falsy count is replaced with 1000. The iteration loop at line 828 uses a numeric comparison against that value.
- `src/js/index.js:4` — English is constructed once at startup, so a later positive custom integer is not overwritten during English-only derivation.
- `src/js/index.js:1783` — setMnemonicLanguage constructs a new Mnemonic after pbkdf2RoundsChanged has already stored the custom integer, so the constructor runs later and overwrites it.
- `src/index.html:139` — The Custom option's value is the non-numeric string custom, which is a truthy PBKDF2 count.
- `src/index.html:141` — The custom rounds field is an input type=number with default value 1, min 1, and pattern [0-9]. Its change listener stores .val() and does not check validity. pattern does not apply to type=number. Clearing the field yields the empty string, and typing 0 yields the string 0, both without a form submit.
- `src/js/index.js:1643` — The submit handler calls preventDefault. That handler runs only for a submit that already passed constraint validation, and seed derivation does not read the count from submit. The change handler has already stored .val().
- `src/js/sjcl-bip39.js:828` — The loop is not the only use of count after the falsy fallback. Line 808 compares count < 0 and throws before this loop when the count is negative. Line 828 runs only while i < count, so a comparison that fails on the first test adds no HMAC.
- `src/js/index.js:364` — The danger banner uses loose equality with 2048 and is not recomputed after the constructor overwrite, so it does not display the count sjcl will actually run.
- `src/js/index.js:705` — calcBip32RootKeyFromSeed stores mnemonic.toSeed as the seed that the page displays and uses to derive addresses.

### Conditions & Containment

- **user_interaction:** The operator enables Show entropy details and sets PBKDF2 rounds to Custom.
- **data_state:** Either the custom field is empty or not a positive integer, or a language whose Mnemonic object is not yet cached is used while the select value remains custom. English is cached at startup, so an already stored positive custom integer survives for English-only use.
- **system_configuration:** PBKDF2_ROUNDS is one global shared by the rounds control, the Mnemonic constructor, and toSeed.

### Bounded Reproduction & Observed Output

- **Principal / Attacker Perspective:** The operator enters a mnemonic and reads the seed and addresses this page derives, trusting the rounds field. With Custom selected, the page writes a seed stretched for 1 or 1000 iterations.
- **Payloads / Fixtures:**
  - `abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about`
  - `TREZOR`
  - `custom`
  - ``
  - `0`
  - `00`
  - `abc`
  - `5000`
  - `2048`
  - `4096`
- **Instructions:**
  1. Load the page, enable Show entropy details, and choose Custom PBKDF2 rounds.
  2. Enter the official 12-word abandon mnemonic and passphrase TREZOR. Clear the custom field and compare the displayed seed with PBKDF2-HMAC-SHA512 at 1000 iterations. Enter 0 and compare it with 1 iteration. Enter 5000 and, while the language stays English, compare it with 5000 iterations.
  3. Set the custom field to 5000 or 2048, then choose a mnemonic language that has not been constructed. The page translates the phrase before toSeed, so the displayed seed is one iteration of the translated phrase rather than the count in the field. Paste the English abandon phrase back without changing rounds: English is already cached, the global stays the string custom, and the displayed seed matches the 1-iteration English seed. With the field left at 2048, the incompatibility banner stays hidden.

**Observed Output:** String and numeric 2048 each made 2048 HMAC-SHA512 calls and matched the published TREZOR seed c55257c360c07c72029aebc1b53c05ed0362ada38ead3e3e9efa3708e53495531f09a6987599d18264c1e1c92f2cf141630c7a3c4ab7c81b2f001698e7463b04 and Node crypto.pbkdf2Sync. The string 4096 made 4096 calls and the string 5000 made 5000 calls, each matching Node at that count. The count custom made 1 call and matched the 1-iteration seed prefix 93b97bc5354ec701. An empty string, numeric 0, null, and undefined each made 1000 calls and matched the 1000-iteration seed prefix 68124db554a3e7ba. The strings 0, 00, and abc each made 1 call and matched the 1-iteration seed. After the count was 5000, constructing Mnemonic while the select value was custom replaced it with custom, and toSeed on the new mnemonic and on the cached English mnemonic performed 1 iteration. With the custom value 2048, loose equality hid the incompatibility banner and that banner was not recomputed after construction; the seed then matched 1 iteration rather than 2048. A negative count threw before any HMAC call and produced no seed. A custom count of 5000 used while English was already cached matched the 5000-iteration seed.

### Source-Level Remediation

Parse the rounds control into a positive integer and store that integer in PBKDF2_ROUNDS. Delete the Mnemonic constructor read of .pbkdf2-rounds, which is the only startup write today, so constructing another language cannot replace the integer with the string custom. Read the custom field or the selected preset at the end of init and again inside calcBip32RootKeyFromSeed before toSeed. Reject an empty, zero, negative, or non-numeric value before PBKDF2: set the global to null, null seed, bip32RootKey, and bip32ExtendedKey, and clear the displayed seed, addresses, extended keys, BIP49 and BIP84 account keys, and BIP85 field. Keep the custom input's hidden-class toggle. Return before calcForDerivationPath when derivation was rejected or the root key is null, so displayBip32Info cannot write a stale seed back. In sjcl, default the count only when it is undefined, require a finite integer of at least 1, and throw with new sjcl.exception.invalid. The current throw omits new, so the method returns undefined and that undefined is what is thrown.

Proposed fix for `src/js/jsbip39.js`:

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

Proposed fix for `src/js/index.js`:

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

Proposed fix for `src/js/sjcl-bip39.js`:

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

---

## 2. [HIGH] Elastos rows keep the account-0 address when the BIP44 account changes

- **Fingerprint:** `coin-encoder/elastos-address-not-bound-to-account`
- **Verdict:** `confirmed`
- **Overall Severity:** `high`
- **Likelihood:** `medium` — The BIP44 tab is active by default and its account field is the normal editable control for a second account. Account 0 with the coin value 2305 set on Elastos selection still matches the published vector. The coin input is readonly, so a different coin type is a direct function argument rather than a normal control while Elastos stays selected.
- **Impact:** `high` — The receiving address and public key in the row are the operator's account-0 key from the same seed, while the private key and the account extended public key belong to the selected account. A payment to the shown address cannot be spent with the private key shown in that row.
- **Confidence:** `high` — A sandboxed Node call to the same elastosjs entry points as calcAddressForELA reproduced the account-0 test vector, the account-1 split, and the account-xpub derivation that matches the account-1 private key. The page assigns those return values to the address row and CSV.

### Description & Root Cause

On the default BIP44 tab, an Elastos row derives its private key at m/44'/coin'/account'/change/index and its address and public key at m/44'/2305'/0'/change/index. With the phrase abandon abandon ability, account 0 and coin 2305 match the repository vector: address EMccDcsn3SwPDcfeQMf3w7utqi8ioWYtkg, public key 02c936d5025b06acc283bf9562700279fd1ea3ce7ee204afca0c07be77bc3b4822, and private key 608f7e64b46a1df51ba6b5b38b0599196afd1f36572b1ec696d7aae65d05045d belong to one key. Account 1 keeps that address and public key, while its private key is the key for ELFkmhJdwpsLEqLfwFufUkdKyC5EYgfzPm. The path label still includes the selected account. The account extended public key from getAccountExtendedPublicKey(seed, coin, account) derives the private key's address, which is a different address from the row. Selecting Elastos writes 2305 into the readonly coin field, so the operator-reachable split is a non-zero account. A direct call with coin 118 at account 0 keeps the coin-2305 address and moves the private key to EZg4QfqizzrnfdNdsDs8TL2GdiYxwoXe8H. Coin type 0 stays on one key in the current helper because the master key defaults to 2305 and getDerivedPrivateKey replaces a falsy coinType with 2305. Comparable BIP44 tools are expected to keep the address and private key in one row on a single derivation.

- **Root Cause:** calcAddressForELA derives the public key with getDerivedPublicKey(getMasterPublicKey(seed), change, index). getMasterPublicKey defaults to coin 2305 and getRootMultiWallet stops at hardened account 0. The private key is getDerivedPrivateKey(seed, coin, account, change, index), which follows the selected coin and account. The address is hashed from that account-0 public key.
- **Intended Behavior:** The Elastos address, public key, and private key in a row must all be m/44'/coin'/account'/change/index for the BIP44 coin, account, change, and row index on screen, and the address must be the address of that private key.

### Ordered Source Trace

1. `[entrypoint]` `src/js/index.js:1524` (`TableRow.calculateValues`) — When the selected network is ELA, the row calls calcAddressForELA with the BIP44 coin, account, change, and the row index.
2. `[propagation]` `src/js/index.js:3860` (`calcAddressForELA`) — The public key is getDerivedPublicKey(getMasterPublicKey(seed), change, index). The seed-only master key is m/44'/2305'/0', and only change and index are appended.
3. `[propagation]` `src/js/index.js:3862` (`calcAddressForELA`) — The private key is getDerivedPrivateKey(seed, coin, account, change, index), so it follows the coin and account passed from the BIP44 fields.
4. `[propagation]` `src/js/index.js:3864` (`calcAddressForELA`) — The address is getAddress of the account-0 public key hex, so the address follows the master public key rather than the private key.
5. `[sink]` `src/js/index.js:1536` (`TableRow.calculateValues`) — addAddressToList writes the account-0 address and public key into the table beside the selected account's private key and the BIP44 path label for that account.

### Supporting Evidence

- `src/js/index.js:3860` — getMasterPublicKey is called with the seed alone, so the coin and account arguments of calcAddressForELA never reach the public derivation.
- `src/js/index.js:3862` — getDerivedPrivateKey receives the selected coin, account, change, and index.
- `src/js/index.js:3830` — displayBip44InfoForELA shows getAccountExtendedPublicKey(seed, coin, account), which is a different node from the address derivation once account is no longer 0.
- `src/js/index.js:1277` — indexText is getDerivationPath plus the row index, and the BIP44 path includes the selected account, so the row label names that account while the Elastos address stays on account 0.
- `src/js/index.js:2721` — Selecting ELA - Elastos calls setHdCoin(2305), which is the coin value passed into calcAddressForELA after network selection.
- `src/index.html:418` — The BIP44 tab is the active tab, so its account field is the visible control for the value TableRow passes into calcAddressForELA.
- `src/index.html:455` — The BIP44 coin input is readonly with an initial value of 0, and script updates it through setHdCoin.
- `src/index.html:463` — The BIP44 account input is editable and defaults to 0.
- `src/js/index.js:2268` — updateCsv copies the address-table cells into the CSV text, including the Elastos address, public key, and private key from the row.
- `tests/spec/tests.js:2312` — The Elastos vector locks only the default account-0 row for phrase abandon abandon ability and does not cover account 1.
- `src/js/bip39-libs.js:1` — getMasterPublicKey defaults coinType to 2305 and stops at account 0. getDerivedPrivateKey uses getMultiWallet, which derives coinType||2305, so a literal coin of 0 follows coin 2305.

### Conditions & Containment

- **user_interaction:** The operator selects ELA - Elastos and sets the editable BIP44 account field to a non-zero value. Selection sets the readonly coin field to 2305.
- **data_state:** A BIP39 seed is available. Account 0 with coin 2305 still produces a matching address, public key, and private key.

### Bounded Reproduction & Observed Output

- **Principal / Attacker Perspective:** The operator generates or enters a mnemonic, selects Elastos, and sets the BIP44 account field to 1 so the next account's receiving address can be funded.
- **Payloads / Fixtures:**
  - `abandon abandon ability`
  - `BIP44 account 1`
  - `BIP44 coin 2305`
- **Instructions:**
  1. Derive the BIP39 seed of abandon abandon ability with PBKDF2-HMAC-SHA512, 2048 rounds, and an empty passphrase.
  2. Call getDerivedPublicKey(getMasterPublicKey(seed), 0, 0) and getAddress on that public key, and call getDerivedPrivateKey(seed, 2305, 1, 0, 0).
  3. Derive the compressed-public-key address of the account-1 private key and compare it with the address returned for the master public key. Also derive change/index from getAccountExtendedPublicKey(seed, 2305, 1).

**Observed Output:** Account 0 and coin 2305 matched address EMccDcsn3SwPDcfeQMf3w7utqi8ioWYtkg, public key 02c936d5025b06acc283bf9562700279fd1ea3ce7ee204afca0c07be77bc3b4822, and private key 608f7e64b46a1df51ba6b5b38b0599196afd1f36572b1ec696d7aae65d05045d. Account 1 kept that address and public key. The account-1 private key b75163119a5a8127a02bf60db7c92a729d539c6f1f5987dcef2404e93b83343f has compressed address ELFkmhJdwpsLEqLfwFufUkdKyC5EYgfzPm. Deriving from getAccountExtendedPublicKey(seed, 2305, 1) produced that same address and public key. A direct call with coin 118 at account 0 kept the coin-2305 address, and the private key's address was EZg4QfqizzrnfdNdsDs8TL2GdiYxwoXe8H. Coin 0 kept the account-0 match. Account 0 at index 1 stayed internally matched, while account 1 at change 1 still paired an account-0 address with the account-1 private key.

### Source-Level Remediation

Derive the Elastos public key from getAccountExtendedPublicKey for the same coin and account used for the private key, then append the same change and index. That derivation reproduced the published account-0 vector and made account 1's address equal the address of the displayed private key. Add a regression for both rows. The reachable mismatch is the account field because the coin input is readonly and Elastos selection sets 2305. In the vendored helper, keep a literal coin type of 0: getAccountExtendedPublicKey passes 0 through, while getDerivedPrivateKey uses coinType||2305. Applying only the account-xpub change to coin 0 produced address ETFq1m1KqHAUurRGL5MqFzbcHA86PXXNTV while the private key stayed on EMccDcsn3SwPDcfeQMf3w7utqi8ioWYtkg.

Proposed fix for `src/js/index.js`:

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

---

## 3. [HIGH] Segwit encoding replaces coin-specific addresses for coins that borrow Bitcoin network parameters

- **Fingerprint:** `coin-encoder/segwit-replaces-coin-address`
- **Verdict:** `confirmed`
- **Overall Severity:** `high`
- **Likelihood:** `medium` — BIP49 and BIP84 are normal tabs and are shown as available, because networkHasSegwit() is true for every coin sitting on the Bitcoin network object. The operator still has to leave the default BIP44 tab, which keeps the coin address.
- **Impact:** `high` — The receive address shown for Ethereum, Ethereum Classic, Ripple, and Bitcoin Cash is a Bitcoin native-segwit or nested-segwit address. A payment of the selected asset cannot arrive there, and a Bitcoin payment to the bc1 address is on the selected coin's derivation path rather than the Bitcoin account path.
- **Confidence:** `high` — The sandboxed node reproduced the repository BIP44 Ethereum and Bitcoin Cash vectors with the bundled libraries, then applied the same segwit network switch and fromOutputScript write TableRow uses. The displayed BIP84 addresses and the replaced coin addresses matched the claimed strings, and the BIP49 branch replaced the Ethereum address as well.

### Description & Root Cause

TableRow.calculateValues writes the coin address for Ethereum-family coins, Ripple, Jingtum, CasinoCoin, Bitcoin Cash, and Simple Ledger, then the BIP49, BIP84, and BIP141 block overwrites only that address. networkHasSegwit() returns true because those coins use libs.bitcoin.networks.bitcoin, or leave that default network in place, and the Bitcoin network object defines p2wpkh and p2wpkhInP2sh. The coin property segwitAvailable:false is stored on Ethereum Classic and several other entries and is never read, and Ethereum does not set it. The sandboxed bundled libraries reproduced the BIP44 test vectors and then the same fromOutputScript write: the BIP84 rows display bc1 addresses while the coin private key and its own address remain the earlier values. BIP49 does the same replacement with a Bitcoin P2SH address. Stellar, Nano, RSK, and ZooBC use network objects without p2wpkh, so calcForDerivationPath returns before this write. Account encoders that run after the segwit block, including EOS, assign their own address again and are outside this displayed-address replacement. Comparable offline derivation tools are expected to keep each coin's address encoding on that coin's key; this path does not.

- **Root Cause:** The generic segwit address write runs after the earlier coin-specific encoders and is gated only by whether the active bitcoinjs network object has p2wpkh or p2wpkhInP2sh. adjustNetworkForSegwit switches the shared Bitcoin network to those parameters, and the per-coin segwitAvailable flag is stored and then ignored.
- **Intended Behavior:** For a coin whose account encoding is not Bitcoin segwit, the address column remains that coin's address for the displayed private key, and the segwit tabs stay unavailable.

### Ordered Source Trace

1. `[entrypoint]` `src/js/index.js:2780` (`networks ETH onSelect`) — Selecting Ethereum assigns libs.bitcoin.networks.bitcoin. The next line calls setHdCoin(60). Ethereum Classic at line 2773 and the other networkIsEthereum coins that use the Bitcoin network do the same. Ripple, Nebulas, Jingtum, and CasinoCoin also assign that network. Bitcoin Cash at line 2366 does not assign a network, so it keeps the current one, which is initialized to Bitcoin.
2. `[propagation]` `src/js/index.js:310` (`tabChanged`) — Opening BIP49, BIP84, or BIP141 calls adjustNetworkForSegwit before the root key and address rows are recalculated. networkChanged calls the same adjustment after the coin onSelect.
3. `[propagation]` `src/js/index.js:2192` (`adjustNetworkForSegwit`) — When a native-segwit tab is selected and the active network object has p2wpkh, the shared network becomes that p2wpkh child. Bitcoin's child uses bech32 prefix bc and pubKeyHash 0, so the following address write is a Bitcoin bc1 address.
4. `[propagation]` `src/js/index.js:2133` (`networkHasSegwit`) — Availability is true when the base bitcoinjs network has p2wpkh. The selected coin's segwitAvailable:false property is not an input. The p2wpkh child points baseNetwork back at Bitcoin, which still has p2wpkh, so the gate stays open and calcForDerivationPath does not hide the tab.
5. `[propagation]` `src/js/index.js:1288` (`TableRow.calculateValues coin encoders`) — The Ethereum branch, which also covers Ethereum Classic, writes the 0x checksum address here and the hex private key at line 1291. Ripple at 1372, Jingtum at 1377, CasinoCoin at 1382, Bitcoin Cash at 1388, and Simple Ledger at 1398 assign their addresses later in the same function and still before the segwit block.
6. `[sink]` `src/js/index.js:1430` (`TableRow.calculateValues segwit block`) — For BIP84, fromOutputScript writes a bc1 address over the coin address. The private-key variable is not assigned in this block. The BIP49 branch at line 1437 replaces the address with a Bitcoin P2SH address, and the BIP141 witness-script branches at lines 1444 and 1452 assign address again.

### Supporting Evidence

- `src/js/index.js:9` — The active network is initialized to libs.bitcoin.networks.bitcoin, which is the network Bitcoin Cash and Simple Ledger keep when their onSelect handlers do not replace it.
- `src/js/index.js:580` — calcForDerivationPath shows the segwit tabs as unavailable and returns only when networkHasSegwit() is false. That control does not fire for the Bitcoin network object.
- `src/js/index.js:1223` — The local segwitAvailable value is assigned from networkHasSegwit(). It is not read from the selected coin's segwitAvailable property.
- `src/js/index.js:1424` — TableRow returns before the segwit address write only when that local networkHasSegwit() value is false.
- `src/js/index.js:2126` — networkHasSegwit inspects only the active bitcoinjs network object and, for a native-segwit tab, the presence of p2wpkh.
- `src/js/index.js:2366` — The Bitcoin Cash onSelect body shows the cashaddr control and does not assign network. The next line sets coin type 145.
- `src/js/index.js:2549` — segwitAvailable:false is stored on Callisto and the other listed coin entries. No statement reads that property; the same identifier at line 1223 is a separate local variable.
- `src/js/index.js:2771` — Ethereum Classic sets segwitAvailable:false and its onSelect still assigns libs.bitcoin.networks.bitcoin. Ethereum's own entry does not set the flag.
- `src/js/index.js:1288` — networkIsEthereum writes a 0x address before the segwit block and leaves a hex private key in place.
- `src/js/index.js:1430` — The p2wpkh branch replaces address through fromOutputScript and does not preserve the coin-specific address.
- `src/js/index.js:1437` — The nested P2SH branch also replaces address. The p2wsh and nested p2wsh branches at lines 1444 and 1452 do the same.
- `tests/spec/tests.js:725` — The BIP44 Ethereum vector for phrase abandon abandon ability is 0xe5815d5902Ad612d49283DEdEc02100Bd44C2772. The sandboxed reproduction matched it before any segwit write, along with the Bitcoin Cash cashaddr vector at line 755.

### Conditions & Containment

- **user_interaction:** The operator selects a coin whose encoder assigns an address before the segwit block and then opens the BIP49, BIP84, or BIP141 tab. The default BIP44 tab keeps the coin address.
- **system_configuration:** The active bitcoinjs network is libs.bitcoin.networks.bitcoin, the default and the network assigned by the affected coins, or another network object that defines p2wpkh or p2wpkhInP2sh. Bitcoin Cash and Simple Ledger do not replace the current network.
- **data_state:** A mnemonic accepted by the phrase check, or another seed or root key, is present so calcForDerivationPath builds address rows. The public phrase abandon abandon ability meets that check and is the phrase used by the repository tests.

### Bounded Reproduction & Observed Output

- **Principal / Attacker Perspective:** The operator is the principal. Choosing an offered segwit tab makes the tool display a Bitcoin deposit address for an Ethereum, Ethereum Classic, Ripple, or Bitcoin Cash account while leaving that coin's private key in the row.
- **Payloads / Fixtures:**
  - `abandon abandon ability`
  - `m/84'/60'/0'/0/0`
  - `m/84'/61'/0'/0/0`
  - `m/84'/144'/0'/0/0`
  - `m/84'/145'/0'/0/0`
  - `m/49'/60'/0'/0/0`
  - `PBKDF2-HMAC-SHA512 2048 rounds, empty passphrase`
- **Instructions:**
  1. Derive the BIP39 seed of the phrase abandon abandon ability with PBKDF2-HMAC-SHA512, 2048 rounds, and an empty passphrase, using the bundled bitcoinjs, ethereumjs-util, bchaddrjs, and ripple alphabet code.
  2. On libs.bitcoin.networks.bitcoin at m/44'/60'/0'/0/0, confirm the Ethereum address is 0xe5815d5902Ad612d49283DEdEc02100Bd44C2772 and the hex private key is the tests.js vector.
  3. Switch the network to bitcoin.p2wpkh and derive m/84'/60'/0'/0/0, m/84'/61'/0'/0/0, m/84'/144'/0'/0/0, and m/84'/145'/0'/0/0. Apply the coin encoder first, then the TableRow p2wpkh fromOutputScript assignment.
  4. On bitcoin.p2wpkhInP2sh, derive m/49'/60'/0'/0/0 and apply the Ethereum encoder followed by the nested P2SH fromOutputScript assignment.

**Observed Output:** The BIP44 Ethereum address and private key match tests.js, and the BIP44 Bitcoin Cash cashaddr is bitcoincash:qzlquk7w4hkudxypl4fgv8x279r754dkvur7jpcsps. On BIP84 the displayed addresses are bc1q0pmcxkhf0y0qrrqsctc0kdvfcjcmjzpunnazpf, bc1qp82x5v6yyu20qklfatqc0z6m0yc05qtsanez0m, bc1qq4c8a2wtdyxxyantsh6fuy7dhufhhazyjhwwg5, and bc1qwqjlydfhjrytafxlygy8yh34pl8qkqyk56aydf. The coin addresses replaced by those strings are 0xb8b1a2fDb317e3f0aF7F814418101E1a158BB057, 0x9428ddEB6675925aB2E695F86Fc0eab761d51058, rVm9NYaSHC1M24npbjqzh9r9Th9Px4uxp, and bitcoincash:qpcztu34x7gv304ymu3qsuj7x58uuzcqjcq6ylyp8y. The Ethereum and Ethereum Classic private keys remain 0x hex and the Ripple and Bitcoin Cash private keys remain their coin encodings. On BIP49 the Ethereum address 0x6Bc0C1d7b88697eD99468bb0cbc6E73855a7D477 is replaced by 3Jyu289JLbamBpzChCnTNiKnCSgoJ1w43y. networkHasSegwit stays true for both the Bitcoin network and its p2wpkh child.

### Source-Level Remediation

Make networkHasSegwit return false when the selected coin sets segwitAvailable to false or uses a non-Bitcoin account encoding. calcForDerivationPath then shows the segwit tabs as unavailable and returns before TableRow, so the generic fromOutputScript write does not replace the coin address. The flag check alone does not cover Ethereum, Ripple, or Bitcoin Cash, because those entries do not set segwitAvailable.

Proposed fix for `src/js/index.js`:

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

---

## 4. [HIGH] VM setup script executes remote installers with no digest check

- **Fingerprint:** `dev_env_setup.sh:unverified-remote-exec`
- **Verdict:** `confirmed`
- **Overall Severity:** `high`
- **Likelihood:** `medium` — The operator must run this script and type virtualmachine, and release_process.md does not call it, so this is not an unattended release job. The script still installs floating targets (google-chrome-stable, the node alias, and unversioned jasmine and selenium-webdriver) and checks no digest for the nvm ref or the driver archives, so a publisher of those targets can change the fetched bytes without editing this repository.
- **Impact:** `high` — bash executes the downloaded nvm installer as the operator. sudo apt-key add installs the fetched Google key as root, and the following sudo apt-get installs unversioned google-chrome-stable as root. A substituted nvm installer runs with the operator's privileges in the starting directory. This check did not modify source files, and no release step invokes the setup script.
- **Confidence:** `high` — The pipelines, floating names, and absence of sha256sum, gpg, integrity, set -e, and pipefail are present in dev_env_setup.sh. In the network-disabled sandbox, piping echo UNVERIFIED_BODY_RAN to bash printed that marker and exited 0. The real script was not run and the remote URLs were not fetched.

### Description & Root Cause

dev_env_setup.sh is the repository's Ubuntu VM setup script. After the operator types virtualmachine, it pipes https://dl-ssl.google.com/linux/linux_signing_key.pub to sudo apt-key add, adds Google's Chrome apt repository, and installs the unversioned package google-chrome-stable as root. It pipes https://raw.githubusercontent.com/nvm-sh/nvm/v0.36.0/install.sh to bash, runs nvm install node, and runs npm install for jasmine and selenium-webdriver with no version and no integrity flag. It downloads geckodriver v0.29.0 and chromedriver 88.0.4324.96 and extracts both into $HOME/.bin, which the script appends to PATH, with no digest check. The file contains no sha256sum, gpg, integrity, set -e, or pipefail. The virtualmachine prompt does not inspect downloaded bytes. tests/package-lock.json records integrity hashes for jasmine 3.9.0 and selenium-webdriver 3.6.0, but the script never runs npm ci, so those hashes are not on this path. release_process.md hashes and signs the release output; neither it, readme.md, nor compile.py invokes this script, and compile.py reads only local files.

- **Root Cause:** dev_env_setup.sh pipes remote bodies to sudo apt-key and bash, extracts remote archives into a directory it places on PATH, and installs floating apt and npm targets, without a sha256sum, gpg, or npm integrity check and without set -e or pipefail.
- **Intended Behavior:** Each downloaded installer, signing key, and driver is saved, checked against a digest committed in this repository, and passed to apt-key, bash, tar, or unzip only after that check succeeds. Node and Chrome are exact versions. Jasmine and selenium-webdriver are installed with npm ci so the integrity hashes in tests/package-lock.json apply.

### Ordered Source Trace

1. `[entrypoint]` `dev_env_setup.sh:35` (`nvm installer`) — curl downloads https://raw.githubusercontent.com/nvm-sh/nvm/v0.36.0/install.sh. The URL names the ref v0.36.0 rather than a commit SHA, and the script does not compute a digest of the body.
2. `[sink]` `dev_env_setup.sh:35` (`bash execution`) — That command pipes the downloaded body to bash, which executes it as the operator. The script's only cd is line 44, so this bash inherits the starting directory. No sha256sum, gpg check, or integrity comparison runs before bash.

### Supporting Evidence

- `dev_env_setup.sh:11` — The script continues only when the typed word equals virtualmachine. That comparison does not hash or pin any download.
- `dev_env_setup.sh:29` — curl streams https://dl-ssl.google.com/linux/linux_signing_key.pub into sudo apt-key add. The script records no key fingerprint.
- `dev_env_setup.sh:32` — sudo apt-get installs google-chrome-stable with no package version, after line 30 adds the Chrome stable apt source as root.
- `dev_env_setup.sh:35` — curl pipes https://raw.githubusercontent.com/nvm-sh/nvm/v0.36.0/install.sh to bash.
- `dev_env_setup.sh:42` — nvm install node selects the floating node alias, with no version recorded in the script.
- `dev_env_setup.sh:45` — npm install --global jasmine passes no version and no integrity flag.
- `dev_env_setup.sh:46` — npm install selenium-webdriver passes no version and no integrity flag. The command is not npm ci.
- `dev_env_setup.sh:48` — wget saves the geckodriver v0.29.0 tarball to /tmp/geckodriver.tar.gz with no checksum.
- `dev_env_setup.sh:49` — tar extracts that geckodriver archive into $HOME/.bin with no digest check.
- `dev_env_setup.sh:51` — wget saves chromedriver 88.0.4324.96 to /tmp/chromedriver.zip with no checksum.
- `dev_env_setup.sh:52` — unzip writes that chromedriver archive into $HOME/.bin. Line 20 appends $HOME/.bin to PATH.
- `tests/package.json:14` — The committed jasmine range is ^3.9.0. The global npm install command does not pass this range.
- `tests/package.json:15` — The committed selenium-webdriver range is ^3.6.0. The setup command does not pass this range.
- `tests/package-lock.json:91` — The lockfile records an integrity hash for jasmine 3.9.0. The setup script's global npm install does not apply it.
- `tests/package-lock.json:207` — The lockfile records an integrity hash for selenium-webdriver 3.6.0. The setup script does not run npm ci, so this hash is not checked.

### Conditions & Containment

- **user_interaction:** The operator runs dev_env_setup.sh and types virtualmachine. No other file in this repository references the script.
- **third_party_dependency:** A publisher who can change the Google key URL, the Chrome stable apt package, the nvm ref v0.36.0, the node alias, the npm names jasmine or selenium-webdriver, or the geckodriver or chromedriver URLs can change the bytes those commands fetch. This repository stores no digest of those bytes.
- **network_routing:** DNS and TLS to those hosts succeed. The local check did not contact them.
- **system_configuration:** The operator starts the script from the repository root, as its header instructs, and later runs tests or python compile.py in that tree. compile.py reads local files and does not fetch these URLs. release_process.md does not call dev_env_setup.sh.

### Bounded Reproduction & Observed Output

- **Principal / Attacker Perspective:** A publisher who can change the bytes fetched for a URL or floating package name written in dev_env_setup.sh. This repository does not check those bytes against a stored digest.
- **Payloads / Fixtures:**
  - `echo UNVERIFIED_BODY_RAN`
  - `https://dl-ssl.google.com/linux/linux_signing_key.pub`
  - `https://raw.githubusercontent.com/nvm-sh/nvm/v0.36.0/install.sh`
  - `https://github.com/mozilla/geckodriver/releases/download/v0.29.0/geckodriver-v0.29.0-linux64.tar.gz`
  - `https://chromedriver.storage.googleapis.com/88.0.4324.96/chromedriver_linux64.zip`
  - `google-chrome-stable`
  - `node`
  - `jasmine`
  - `selenium-webdriver`
- **Instructions:**
  1. Read dev_env_setup.sh lines 27 through 52 and note each curl, wget, nvm, apt-get, and npm command.
  2. Confirm the file contains no sha256sum, gpg, integrity argument, set -e, or pipefail.
  3. With networking disabled, pipe the dummy body echo UNVERIFIED_BODY_RAN to bash and observe that marker on stdout. Do not execute dev_env_setup.sh and do not fetch the remote URLs.

**Observed Output:** The read-only scan of dev_env_setup.sh recorded integrity_token_present false, set_e false, and pipefail false. The only cd is line 44, after the bash pipeline at line 35. Piping echo UNVERIFIED_BODY_RAN to bash printed UNVERIFIED_BODY_RAN and exited 0. The real script was not executed and the remote URLs were not fetched. release_process.md, readme.md, and compile.py do not mention dev_env_setup.sh, and compile.py contains no URL.

### Source-Level Remediation

Save each installer, key, and driver to a file and require a 64-hex sha256 before apt-key add, bash, tar, or unzip, so an unreviewed placeholder stops the script. Keep the Chrome apt source and apt-get update at lines 30-31, then install the exact Chrome version. After the checked nvm installer, load nvm.sh and bash_completion the way lines 38-40 do, without nounset, then install the exact Node version. NODE_VERSION must be a release whose npm can install tests/package-lock.json (lockfileVersion 2). From tests/, run npm ci so the lockfile integrity hashes for jasmine 3.9.0 and selenium-webdriver 3.6.0 are applied, and link that jasmine binary into $HOME/.bin, which line 20 already places on PATH.

Proposed fix for `dev_env_setup.sh`:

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

---

## 5. [HIGH] BIP85 index and byte length accept a numeric prefix and derive a different child

- **Fingerprint:** `src/js/index.js:calcBip85:parseInt-prefix`
- **Verdict:** `confirmed`
- **Overall Severity:** `high`
- **Likelihood:** `medium` — The index and byte-length boxes are unrestricted text on a page whose other secret fields are hexadecimal, and calcBip85 runs on every input event. A value such as 0x10 or 1.5 is accepted with no error.
- **Impact:** `high` — The displayed child mnemonic or entropy belongs to the truncated integer while the field still shows the original string. 0x10 selects the official index-0 child, so funds can be placed in that primary child while the operator records an index that does not regenerate it.
- **Confidence:** `high` — The extracted calcBip85 function and the vendored BIP85 implementation reproduced the official index-0 test vector, and the same sandboxed run showed 0x10, 1.5, 1e2, and 32abc collapsing to prefix integers while the typed fields stayed unchanged.

### Description & Root Cause

The BIP85 index and byte-length controls are plain text. calcBip85 reduces each with parseInt radix 10, which keeps a leading integer and discards the rest of the field. When that integer is still a legal BIP85 index, or a hex byte length in 16..64, the library derives it and the child secret is written to the BIP85 output. The typed field is not replaced, so the secret shown is the child of a different index or length than the full field denotes. The value 0x10 selects index 0, the same child as the default index. Language and mnemonic length are select values, not this free-text path. An empty or negative index is rejected after parsing and the output is cleared.

- **Root Cause:** parseInt(DOM.bip85index.val(), 10) and parseInt(DOM.bip85bytes.val(), 10) do not require the whole string to be a canonical integer. The vendored BIP85 isValidIndex check only sees that already parsed number and accepts any number greater than or equal to zero, and deriveHex only then requires the parsed byte length to be in 16..64. A prefix that passes those checks is derived, and neither text field is written back before the result is assigned.
- **Intended Behavior:** The index is the integer written in the field, in 0..2147483647, and the byte length is an integer in 16..64. Any other string is rejected and no child secret is displayed.

### Ordered Source Trace

1. `[entrypoint]` `src/index.html:379` (`bip85-index`) — The BIP85 index control is an unrestricted text input with no pattern. The byte-length control is the same kind of text input at src/index.html:371.
2. `[propagation]` `src/js/index.js:175` (`init`) — Each input event on the index field calls calcBip85. The byte-length field is wired the same way at src/js/index.js:176.
3. `[propagation]` `src/js/index.js:550` (`calcBip85`) — The index string is reduced with parseInt radix 10. For the hex application the byte length is reduced the same way at src/js/index.js:562.
4. `[propagation]` `src/js/index.js:556` (`calcBip85`) — deriveBIP39 is called with the truncated index. deriveWIF and deriveXPRV use that same index, and the hex application calls deriveHex at src/js/index.js:564 with the truncated byte length.
5. `[sink]` `src/js/index.js:568` (`calcBip85`) — The derived child secret is written to the BIP85 output field. The index and byte-length inputs are left as typed.

### Supporting Evidence

- `src/index.html:379` — The index control is input type text with default value 0. The byte-length control at src/index.html:371 is input type text with default value 64. Neither element constrains the text to a whole decimal integer.
- `src/js/index.js:550` — The index passed to derivation is parseInt of the field, radix 10. A sandboxed run of this function against the vendored BIP85 module, using the official test mnemonic, parsed field 0x10 to 0 and produced the official index-0 child while leaving the field as 0x10. Field 1.5 parsed to 1 and matched a direct index-1 derivation. Field 1e2 parsed to 1 and did not match index 100. Field -1 and an empty field raised BIP85: BIP39 invalid index and cleared the output.
- `src/js/index.js:562` — The hex byte length is parseInt of the field, radix 10. The same run parsed bytes field 32abc to 32, left the field as 32abc, and wrote the same 64-character entropy as a canonical 32-byte derivation.
- `src/js/index.js:568` — On success the child secret is assigned to the BIP85 output. index.js reads each input once and never assigns the parsed integer back, which the run showed by leaving 0x10, 1.5, 1e2, and 32abc in place after a secret was displayed.

### Conditions & Containment

- **user_interaction:** The operator turns on BIP85 and types an index or byte length that has a numeric prefix plus extra characters, such as 0x10, 1.5, 1e2, or 32abc.
- **data_state:** A BIP32 root private key is present in the root-key field so calcBip85 can build a master node.

### Bounded Reproduction & Observed Output

- **Principal / Attacker Perspective:** The operator reads the BIP85 output as the child for the exact index string still sitting in the index box.
- **Payloads / Fixtures:**
  - `install scatter logic circle pencil average fall shoe quantum disease suspect usage`
  - `0`
  - `0x10`
  - `1.5`
  - `1e2`
  - `32abc`
- **Instructions:**
  1. Enter the official BIP85 test mnemonic and enable BIP85 with English and 12 words.
  2. Set the index to 0 and read the child mnemonic.
  3. Change the index to 0x10 and read the child again.
  4. Change the index to 1.5 and compare it with index 1.
  5. Change the index to 1e2 and compare it with index 1 and index 100.
  6. Switch the application to hex, set bytes to 32abc, and compare the entropy with bytes 32.

**Observed Output:** Index 0 produced girl mad pet galaxy egg matter matrix prison refuse sense ordinary nose, matching a direct BIP85 index-0 derivation. Index 0x10 stayed 0x10, parsed to 0, and produced that same mnemonic; it did not match a direct index-16 derivation. Index 1.5 stayed 1.5, parsed to 1, and produced mystery car occur shallow stable order number feature else best trigger curious. Index 1e2 stayed 1e2, parsed to 1, and matched index 1 rather than index 100. Bytes 32abc stayed 32abc, parsed to 32, and matched the 64-hex-character entropy of a 32-byte derivation. Blank and negative indexes raised BIP85: BIP39 invalid index and cleared the child field.

### Source-Level Remediation

Accept only a canonical decimal integer. Bind the BIP85 index to 0..2147483647 and, in the hex branch, the byte length to 16..64. Write that integer back to the field before deriving so the displayed field is the value that was derived. Keep the existing catch, which clears the BIP85 output when parsing throws.

Proposed fix for `src/js/index.js`:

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

---

## 6. [MEDIUM] NFC Korean mnemonics are rejected against the English wordlist

- **Fingerprint:** `bip39.mnemonic.membership-before-nfkd`
- **Verdict:** `confirmed`
- **Overall Severity:** `medium`
- **Likelihood:** `medium` — The 0x5A fixture and all 30 distinct 16-byte NFC Korean mnemonics were rejected, and all 2048 stored Korean words differ from their composed NFC syllables. Phrases generated by this tool remain NFKD and are accepted. Sampled NFC French, Spanish, and Japanese phrases were accepted.
- **Impact:** `medium` — Derivation stops with an error, so the page does not show a wrong address. The operator cannot recover that valid mnemonic here. For the 0x5A fixture the error suggests the English word able in place of a real Korean word, and that word's NFKD form is written to the console.
- **Confidence:** `high` — getLanguageFromPhrase and findPhraseErrors extracted from src/js/index.js were run against the repository Korean wordlist and the vendored fast-levenshtein used by findNearestWord. NFC rejection as english, NFKD acceptance as korean, and seed equality with Node PBKDF2 at 2048 iterations were observed for the 16-byte 0x5A fixture, and the same rejection was observed for 30 further 16-byte Korean mnemonics.

### Description & Root Cause

BIP39 Korean words are stored in NFKD jamo, and every one of the 2048 entries differs from its NFC form. findPhraseErrors NFKD-normalizes the phrase before the membership test, but the language used for that test is chosen by getLanguageFromPhrase from the raw phrase. NFC Hangul matches no wordlist, every language scores zero, and the zero-score tie returns english because it is the first key. The normalized jamo are then looked up in the English list, so a valid Korean mnemonic is reported as an unknown word with an English suggestion. The same NFC string stretches to the correct 2048-iteration BIP39 seed, and the tool accepts the phrase when it is already in the wordlist's NFKD form.

- **Root Cause:** getLanguageFromPhrase splits and looks up words before NFKD normalization. A phrase whose raw words match nothing still produces a zero-score tie, and mostMatchedLanguages[0] is english. findPhraseErrors then calls getLanguage, which reads that raw DOM value, and tests the already-normalized words against the English wordlist.
- **Intended Behavior:** Language detection, 2048-word membership, and the SHA-256 checksum all run on the NFKD form of the mnemonic. A Korean mnemonic typed or pasted in NFC is accepted as Korean and derives the same seed as its NFKD form. A phrase that matches no list does not select English merely because every score is zero.

### Ordered Source Trace

1. `[entrypoint]` `src/index.html:241` (`textarea#phrase`) — The operator pastes or types a Korean mnemonic into the phrase field. The field keeps the supplied code points, including NFC Hangul, and index.js does not normalize that value before validation.
2. `[propagation]` `src/js/index.js:1731` (`getLanguageFromPhrase`) — The raw phrase is split on whitespace and each token is passed to WORDLISTS[l].indexOf with no NFKD step. NFC Korean syllables match none of the ten lists.
3. `[propagation]` `src/js/index.js:1760` (`getLanguageFromPhrase`) — mostMatches starts at 0, so every language is pushed on the zero-score tie. The first entry is english, and the function returns english. The URL hash is not consulted.
4. `[propagation]` `src/js/index.js:846` (`findPhraseErrors`) — The phrase argument is NFKD-normalized after language selection. Korean syllables become the jamo stored in the Korean wordlist.
5. `[sink]` `src/js/index.js:856` (`findPhraseErrors`) — Each normalized jamo word is tested against WORDLISTS.english. The miss returns a not-in-wordlist error and phraseChanged returns before toSeed. The unmatched real word is also written to the console.

### Supporting Evidence

- `src/js/wordlist_korean.js:2` — The Korean list is stored as NFKD jamo. All 2048 entries differ from their NFC form, and none of those NFC forms occur in the other nine lists, so a raw NFC token never hits indexOf.
- `src/js/index.js:1737` — Language scoring uses WORDLISTS[l].indexOf on the un-normalized token.
- `src/js/index.js:1745` — The best score is initialized to 0, and an equal score appends that language, so an all-zero result still selects a language.
- `src/js/index.js:1760` — The selected language is mostMatchedLanguages[0]. Insertion order makes that english when every score is zero.
- `src/js/index.js:855` — findPhraseErrors asks getLanguage again, which re-reads the raw field, and then requires each NFKD word to be a member of that language's list.

### Conditions & Containment

- **user_interaction:** The operator supplies a valid Korean BIP39 mnemonic in NFC. The tool's own generator writes NFKD jamo and that form is accepted.
- **data_state:** Every stored Korean word differs from its NFC form, so the raw phrase matches zero words in every list. French (366), Spanish (334), and Japanese (644) stored words differ under NFC; thirty NFC phrases in each of those languages were still detected as that language and accepted.

### Bounded Reproduction & Observed Output

- **Principal / Attacker Perspective:** The operator pastes a valid Korean recovery phrase in the form produced by a normal input method and expects the BIP39 seed. The page rejects the phrase and suggests an English word.
- **Payloads / Fixtures:**
  - `5a5a5a5a5a5a5a5a5a5a5a5a5a5a5a5a`
- **Instructions:**
  1. Build the Korean mnemonic for 16 bytes of 0x5A with the Korean wordlist and the BIP39 checksum, then NFC-normalize that sentence.
  2. Pass the NFC sentence to findPhraseErrors while the phrase field still holds the NFC sentence, and record the detected language.
  3. NFKD-normalize the same sentence, run findPhraseErrors again, and compare Mnemonic.toSeed of the NFC sentence at 2048 iterations with PBKDF2-HMAC-SHA512 of the NFKD sentence.

**Observed Output:** The NFC sentence was detected as english and findPhraseErrors returned "비닐 not in wordlist, did you mean able?". The NFKD sentence was detected as korean and accepted. toSeed of the NFC sentence matched the 2048-iteration BIP39 seed of the NFKD sentence, including Node crypto.pbkdf2Sync SHA-512 and 2048 HMAC-SHA512 calls. The same english detection and rejection happened for all 30 distinct 16-byte NFC Korean mnemonics. The unmatched NFKD word was passed to console.log. location.hash #korean left the detection as english.

### Source-Level Remediation

NFKD-normalize the phrase at the start of getLanguageFromPhrase, before splitting and scoring. If the best score is still zero, return an empty language so getLanguage can apply the URL hash or the explicit English default instead of a zero-score tie, and warn on multiple languages only when that score is positive. convertPhraseToNewLanguage must return the original phrase when the detected language or the URL language is missing, and must index the NFKD form: an empty key makes WORDLISTS[language] undefined and throws, and raw NFC syllables are absent from the Korean list. showWordIndexes must NFKD-normalize before indexOf, because phraseChanged calls it after a now-accepted NFC Korean phrase and would otherwise record -1 for every word. Remove the console.log of the unmatched token.

Proposed fix for `src/js/index.js`:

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

Proposed fix for `src/js/index.js`:

```javascript
            if (WORDLISTS[language].indexOf(word) == -1) {
                var nearestWord = findNearestWord(word);
                return word + " not in wordlist, did you mean " + nearestWord + "?";
            }
```

Proposed fix for `src/js/index.js`:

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

Proposed fix for `src/js/index.js`:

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

---

## 7. [MEDIUM] Ripple, Jingtum, and CasinoCoin private-key converters slice BIP38 ciphertext into a different scalar

- **Fingerprint:** `coin-encoder/base58-priv-slice-non-wif`
- **Verdict:** `confirmed`
- **Overall Severity:** `medium`
- **Likelihood:** `low` — The use-bip38 checkbox is unchecked by default. The failure requires that checkbox together with XRP, SWTC, or CSC. The ordinary WIF path matches the published vectors.
- **Impact:** `high` — The private-key cell and CSV contain the 64-hex slice 42c05ff1644b544f2cf88fe87f39775c2f8275b21cfb666dcf6543b2979345cd, while the address cell contains rn91sgegnudcdgv42kEdF8noVpy9KmYYBA, the uncompressed address of scalar a869f16215c3cd7b6c5f448344bc8688cba70b734bbe189b2c48098a2c15dd53. The 6P ciphertext requested by the checkbox is replaced before export, and the sliced value encodes to rBrBD6b98azMPUxSR1Ni1hWR9thA3zehSd.
- **Confidence:** `high` — The sandbox matched the XRP, SWTC, and CSC WIF vectors, then called libs.bip38.encrypt on the uncompressed XRP scalar with compressed false and observed the 64-hex slice above. All three converters returned that slice, and keyPair.d.toBuffer(32) reproduced the published scalar.

### Description & Root Cause

XRP, SWTC, and CSC rows base58-decode the current private-key string with the Bitcoin alphabet and return hex.slice(2, 66). A checksum-valid WIF round-trips to the 32-byte scalar and matches the repository vectors. When the BIP38 checkbox is set, TableRow rebuilds an uncompressed ECPair and libs.bip38.encrypt replaces the WIF with a 6P ciphertext before those branches run. For the XRP test phrase and password dummy-password the ciphertext was 58 characters beginning with 6P, and the sliced field was a different 64-hex value from the real scalar, in the same shape as a normal Ripple secret in this tool. The address beside it was rn91sgegnudcdgv42kEdF8noVpy9KmYYBA, the ripple encoding of the real uncompressed key. The sliced scalar encodes to rBrBD6b98azMPUxSR1Ni1hWR9thA3zehSd. convertJingtumPriv and convertCasinoCoinPriv use the same slice and returned the same hex for this ciphertext. The NA placeholder used for an extended public key decodes to cb. A WIF whose last character was changed still returned the original scalar; that altered string failed the base58 checksum.

- **Root Cause:** convertRipplePriv, convertJingtumPriv, and convertCasinoCoinPriv base58-decode the private-key field and return hex.slice(2, 66) with no length or checksum check. TableRow runs that conversion after BIP38 encryption has replaced the WIF.
- **Intended Behavior:** Those coins should show the 32-byte scalar hex only when the value being converted is a checksum-valid WIF of that scalar. A BIP38 ciphertext must remain the ciphertext, and an xpub row must keep the NA placeholder.

### Ordered Source Trace

1. `[entrypoint]` `src/index.html:844` (`BIP38 checkbox`) — The operator enables the use-bip38 checkbox, which is present and unchecked by default, and supplies the BIP38 password used for the address table.
2. `[propagation]` `src/js/index.js:1220` (`TableRow`) — TableRow copies the checkbox into useBip38 and the password field into bip38password before calculateValues runs.
3. `[propagation]` `src/js/index.js:1249` (`TableRow.calculateValues`) — useBip38 forces an uncompressed ECPair, so the address and WIF are taken from that uncompressed key.
4. `[propagation]` `src/js/index.js:1270` (`TableRow.calculateValues`) — For every network other than Groestlcoin, libs.bip38.encrypt replaces the WIF in privkey with BIP38 ciphertext. XRP, SWTC, and CSC use the Bitcoin network, so this assignment runs.
5. `[propagation]` `src/js/index.js:1371` (`TableRow.calculateValues`) — The XRP branch passes the current private-key string to convertRipplePriv.
6. `[sink]` `src/js/ripple-util.js:8` (`convertRipplePriv`) — The function base58-decodes the private-key field and returns hex.slice(2, 66). That return value is written into the private-key cell and copied into the CSV.

### Supporting Evidence

- `src/js/ripple-util.js:8` — convertRipplePriv decodes with the Bitcoin base58 alphabet and slices a fixed hex window, with no WIF length or checksum test.
- `src/js/jingtum-util.js:8` — convertJingtumPriv uses the same unchecked hex.slice(2, 66) as convertRipplePriv.
- `src/js/casinocoin-util.js:8` — convertCasinoCoinPriv uses the same unchecked hex.slice(2, 66) as convertRipplePriv.
- `src/js/index.js:1270` — For every non-Groestlcoin network, BIP38 encryption overwrites privkey before the XRP, SWTC, and CSC branches run.
- `src/js/index.js:1371` — The XRP branch passes the current private-key string to convertRipplePriv.
- `src/js/index.js:1376` — The SWTC branch passes the current private-key string to convertJingtumPriv.
- `src/js/index.js:1381` — The CSC branch passes the current private-key string to convertCasinoCoinPriv.
- `src/js/index.js:1618` — addAddressToList writes the converted private-key string into the table cell with text().
- `src/js/index.js:2277` — updateCsv appends each visible cell, including the private key, to the CSV text.
- `tests/spec/tests.js:477` — The XRP vector expects a 64-hex private key, which is the same shape produced by slicing a BIP38 string.
- `src/index.html:844` — The use-bip38 checkbox is rendered without a checked attribute, so BIP38 is off until the operator enables it.

### Conditions & Containment

- **user_interaction:** The operator selects XRP, SWTC, or CSC and enables the BIP38 private-key checkbox, or derives from an extended public key so the private-key field is NA.
- **data_state:** BIP38 encryption has replaced the WIF with a 6P base58 string before the coin converter runs. With BIP38 off, the generated WIF still converts to the real scalar.

### Bounded Reproduction & Observed Output

- **Principal / Attacker Perspective:** The operator turns on BIP38, chooses Ripple, and saves the address table or CSV as the encrypted backup of the derived account.
- **Payloads / Fixtures:**
  - `ill clump only blind unit burden thing track silver cloth review awake useful craft whale all satisfy else trophy sunset walk vanish hope valve`
  - `dummy-password`
  - `XRP - Ripple`
- **Instructions:**
  1. Derive m/44'/144'/0'/0/0 from the BIP39 seed of the XRP test phrase and confirm convertRipplePriv of its WIF equals the test scalar.
  2. Build the uncompressed ECPair, BIP38-encrypt the scalar with password dummy-password and the compressed flag false, then pass the ciphertext to convertRipplePriv.
  3. Compare the sliced hex with the real scalar and with the ciphertext, and compare the ripple encoding of the uncompressed address with the compressed test address.

**Observed Output:** The WIF path matched address rLTFnqbmCVPGx6VfaygdtuKWJgcN4v1zRS and scalar a869f16215c3cd7b6c5f448344bc8688cba70b734bbe189b2c48098a2c15dd53. The WIF decoded to 38 bytes and its checksum was valid. libs.bip38.encrypt of the uncompressed scalar with password dummy-password and compressed false returned 6PRNgWUP5G2MrcJ1QeuW1UwuUqyeCZw6skD8t6CMNh5BcsXPCPv4JhaWcq, 58 characters with prefix 6P and 43 decoded bytes. convertRipplePriv returned 42c05ff1644b544f2cf88fe87f39775c2f8275b21cfb666dcf6543b2979345cd. convertJingtumPriv and convertCasinoCoinPriv returned that same hex. The uncompressed address was rn91sgegnudcdgv42kEdF8noVpy9KmYYBA and the compressed address remained rLTFnqbmCVPGx6VfaygdtuKWJgcN4v1zRS. An uncompressed ECPair of the sliced hex encoded to rBrBD6b98azMPUxSR1Ni1hWR9thA3zehSd. convertRipplePriv, convertJingtumPriv, and convertCasinoCoinPriv of NA each returned cb. SWTC m/44'/315'/0'/0/0 and CSC m/44'/359'/0'/0/0 WIF conversions matched their test vectors. Changing the WIF last character to L2s5uTtxHbD7YSj87pSJjMgECUiuAt2b3Yv2qjAYmMtC4zCwga2k still returned the original scalar, and that string failed the base58 checksum.

### Source-Level Remediation

When the row has a private key and BIP38 is off, format the XRP, SWTC, and CSC private key with keyPair.d.toBuffer(32).toString('hex') and do not call the base58 slice. When BIP38 is on, leave the 6P ciphertext in place; when the key is neutered, leave NA in place. The address conversion stays. The existing WIF vectors remain the published 64-hex scalars, and a BIP38 row keeps the 6P string beside the uncompressed address of that same key.

Proposed fix for `src/js/index.js`:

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

---

## 8. [MEDIUM] BCH, SLP, Handshake, and Tron keep the previously selected network

- **Fingerprint:** `coin-encoder/unbound-network-version`
- **Verdict:** `confirmed`
- **Overall Severity:** `medium`
- **Likelihood:** `medium` — Switching coins in the dropdown is a normal use of this page. The mismatch appears when the previous coin's version bytes differ from Bitcoin. The initial network is Bitcoin, so choosing Bitcoin Cash, Simple Ledger Protocol, Handshake, or Tron first keeps Bitcoin version bytes, which is the case covered by the existing Bitcoin Cash tests.
- **Impact:** `medium` — Legacy Bitcoin Cash and Simple Ledger Protocol show the previous coin's address and WIF, and the root extended key uses that coin's prefix on every path. The default cashaddr, BitPay, and SLP conversions reject the stale version byte, so those address rows are omitted. Handshake keeps a handshake address beside the previous coin's WIF. Tron rebuilds its account address and hex private key, leaving the extended-key prefix stale. The payload under those version bytes is the operator's own derived key.
- **Confidence:** `high` — The four onSelect handlers leave the outer network unchanged, and a sandboxed derivation with the bundled bitcoinjs and bchaddr libraries reproduced the Bitcoin, Litecoin, and Dogecoin addresses, WIF values, root prefixes, and conversion errors.

### Description & Root Cause

networkChanged calls the selected coin's onSelect and then derives keys with the outer network object. Its local network variable is only the coin entry. Bitcoin Cash, Simple Ledger Protocol, Handshake, and Tron update the coin type and, for the first two, reveal the address-format radios, while leaving that outer network unchanged. Version bytes written by the previous coin therefore remain the encoding parameters. The page initializes network to Bitcoin, so choosing one of these four coins first still matches the existing Bitcoin Cash tests. After Litecoin or Dogecoin, legacy Bitcoin Cash and Simple Ledger Protocol addresses and WIF values use the previous coin's version bytes, and cashaddr, BitPay, and SLP conversion reject that address. Handshake rebuilds its address from the public key, and Tron rebuilds its address at version 0x41 and its hex private key. Both still display the previous coin's extended-key prefix, and Handshake also keeps that coin's WIF. displayBip32Info writes the root key before address formatting, so the stale prefix is already shown when conversion throws and the address row is omitted. The other coin handlers in this file assign a network object before encoding, which is the version-byte binding BIP32 tools apply to the selected coin.

- **Root Cause:** The BCH, SLP, HNS, and TRX onSelect handlers leave the outer network object unchanged. They update the coin type and, for BCH and SLP, reveal the address-format radios. HDNode.fromSeedHex, getAddress, toWIF, and extended-key encoding then keep the previous coin's version bytes.
- **Intended Behavior:** Choosing a coin installs that coin's network parameters before the root key, WIF, and addresses are encoded. BCH and SLP use Bitcoin version bytes and then apply their cashaddr, BitPay, or SLP conversion. Handshake and Tron start from those same Bitcoin version bytes, then apply their own address encoding, and Tron also replaces the private-key text with the hex scalar.

### Ordered Source Trace

1. `[entrypoint]` `src/js/index.js:210` (`networkChanged`) — A coin dropdown change clears derived keys, hides the Bitcoin Cash and Litecoin containers, calls the selected entry's onSelect, runs adjustNetworkForSegwit, and calls seedChanged when a seed is already present.
2. `[propagation]` `src/js/index.js:2365` (`networks BCH onSelect`) — The Bitcoin Cash handler reveals the address-type radios and sets coin type 145 while leaving the outer network at the previous coin's parameters.
3. `[propagation]` `src/js/index.js:2187` (`adjustNetworkForSegwit`) — adjustNetworkForSegwit replaces network only when the current object has baseNetwork, or when the active tab selects a segwit parameter set. Litecoin and Dogecoin have no baseNetwork property, and the default BIP44 tab selects neither, so the previous network remains in place.
4. `[sink]` `src/js/index.js:453` (`seedChanged`) — seedChanged builds the root key with HDNode.fromSeedHex(seed, network). The network argument is the one left by the previous coin, and the later root, WIF, and address encoding use that key.

### Supporting Evidence

- `src/js/index.js:9` — The outer network is initialized to libs.bitcoin.networks.bitcoin, so the first selection of these coins encodes with Bitcoin version bytes.
- `src/js/index.js:216` — networkChanged binds its local network variable to the selected coin entry before calling onSelect. That binding leaves the outer encoding network unchanged.
- `src/js/index.js:3028` — The Litecoin onSelect assigns libs.bitcoin.networks.litecoin, which is the network that remains when a later handler does not replace it.
- `src/js/index.js:2678` — The Dogecoin onSelect assigns libs.bitcoin.networks.dogecoin, which remains the encoding network for a later Bitcoin Cash selection.
- `src/js/index.js:2365` — The Bitcoin Cash onSelect reveals the address-type container and calls setHdCoin(145) with no assignment to network.
- `src/js/index.js:3447` — The Simple Ledger Protocol onSelect reveals the address-type container and calls setHdCoin(245) with no assignment to network.
- `src/js/index.js:2913` — The Handshake onSelect only calls setHdCoin(5353).
- `src/js/index.js:3546` — The Tron handler body calls setHdCoin(195) and does not assign network.
- `src/js/index.js:2187` — adjustNetworkForSegwit rewrites network when baseNetwork is present. The segwit parameter branches below this check are taken only for a selected segwit mode.
- `src/index.html:418` — The BIP44 tab is the active derivation tab, so the reproduced path does not enter the segwit parameter branches.
- `src/js/index.js:453` — seedChanged passes the current network into HDNode.fromSeedHex.
- `src/js/index.js:1152` — displayBip32Info reads the root key base58 here, before displayAddresses builds any address row.
- `src/js/index.js:1257` — TableRow takes the address from keyPair.getAddress, which uses the network stored on the derived key.
- `src/js/index.js:1262` — The private key is first set to keyPair.toWIF on that same network.
- `src/js/index.js:1388` — Bitcoin Cash cashaddr mode passes the getAddress result to bchaddr.toCashAddress. Legacy mode leaves that address unchanged, and the following branch is BitPay conversion.
- `src/js/index.js:1398` — Simple Ledger Protocol cashaddr mode passes the same address to bchaddrSlp.toSlpAddress.
- `src/js/index.js:1337` — Handshake replaces the address from KeyRing.fromPublic and leaves the WIF already stored in privkey.
- `src/js/index.js:1300` — Tron replaces the address with base58check version 0x41. The following private-key assignment stores the scalar as hex.
- `src/js/bitcoinjs-extensions.js:181` — Dogecoin pubKeyHash is 0x1e. The legacy address for the Bitcoin Cash path after Dogecoin decoded to version 30.
- `src/js/bitcoinjs-extensions.js:183` — Dogecoin wif is 0x9e. The WIF for that path decoded to version 158.

### Conditions & Containment

- **user_interaction:** The operator selects Litecoin or Dogecoin, then selects Bitcoin Cash, Simple Ledger Protocol, Handshake, or Tron, with the BIP44 tab left active.
- **data_state:** A seed is present, so networkChanged calls seedChanged and re-encodes the root key with the leftover network. Bitcoin Cash legacy mode shows that network's address and WIF. The default cashaddr mode, BitPay, and Simple Ledger Protocol conversion throw before the address row is added.

### Bounded Reproduction & Observed Output

- **Principal / Attacker Perspective:** The operator selects a new coin and reads the receive address, WIF, and root key shown for that coin. The version bytes from the previous selection are the ones used to encode those values.
- **Payloads / Fixtures:**
  - `5eb00bbddcf069084889a8ab9155568165f5c453ccb85e70811aaed6f6da5fc19a5ac40b389cd370d086206dec8aa6c43daea6690f20ad3d8d48b2d2ce9e38e4`
  - `m/44'/145'/0'/0/0`
  - `abandon abandon ability`
  - `LTC - Litecoin`
  - `DOGE - Dogecoin`
  - `BCH - Bitcoin Cash`
  - `legacy`
- **Instructions:**
  1. Load the bundled bitcoinjs networks from src/js/bip39-libs.js and src/js/bitcoinjs-extensions.js.
  2. Derive the public test seed at m/44'/145'/0'/0/0 once with libs.bitcoin.networks.bitcoin and once with libs.bitcoin.networks.litecoin, the network stored by the Litecoin onSelect and left in place by the Bitcoin Cash onSelect.
  3. Encode getAddress, toWIF, and the root toBase58 for both networks. Pass each legacy address to bchaddr.toCashAddress, bchaddr.toBitpayAddress, and bchaddrSlp.toSlpAddress. Build the Handshake address with KeyRing.fromPublic and the Tron address with base58check version 0x41.
  4. Derive the seed for the mnemonic abandon abandon ability at 2048 PBKDF2 rounds and repeat the address, WIF, root prefix, and conversion checks with libs.bitcoin.networks.dogecoin and libs.bitcoin.networks.bitcoin.

**Observed Output:** The public test seed at m/44'/145'/0'/0/0 encodes under Bitcoin as address 1mW6fDEMjKrDHvLvoEsaeLxSCzZBf3Bfg, WIF prefix Kx, root prefix xprv, and cashaddr bitcoincash:qqyx49mu0kkn9ftfj6hje6g2wfer34yfnq5tahq3q6. Under the Litecoin network it encodes as address LKzTMsX4SPZuU6cW6wEArfQieRMqNfjdzH, WIF T4RWMnYpx6edMW3gf3B2Mmb4thGmFLx47VzcRvMZ1iwjKqieLeF1, and root prefix Ltpv. toCashAddress, toBitpayAddress, and toSlpAddress throw Received an invalid Bitcoin Cash address as input. Handshake address hs1qykxx73mpzz84n2l2dc943mf3vr0cur7p4yhr8m is the same under both networks, while the WIF changes. Tron address TAWBwqYrBuzyryZ4yLjXW94p2VQHzFRtNj and hex private key 28e9c4f61f735a059af93e0d9aca0b640126c827975841ad83723ccef295e659 are the same under both networks, while the root prefix changes from xprv to Ltpv. For the mnemonic abandon abandon ability, Bitcoin parameters produce legacy address 1JKvb6wKtsjNoCRxpZ4DGrbniML7z5U16A, WIF KxbCheZjSzF48zyka4QK1ToSYmz3REZiePU6FPc99qqFs8WuHyVY, and cashaddr bitcoincash:qzlquk7w4hkudxypl4fgv8x279r754dkvur7jpcsps. Dogecoin parameters produce legacy address DNU28MsyCHdfLCcZZ93mpcmPbV4RPkQ6C8, WIF QPz7rVNihbjBNXNoALF6tge41p1cTnhXXeA131zytCScK4VU5pZf, and root prefix dgpv, with address version 30 and WIF version 158. The same three conversions throw.

### Source-Level Remediation

Assign libs.bitcoin.networks.bitcoin in the Bitcoin Cash, Simple Ledger Protocol, Handshake, and Tron onSelect handlers before setHdCoin and address formatting. Keep the existing cashaddr, BitPay, SLP, Handshake, and Tron conversions on that network.

Proposed fix for `src/js/index.js`:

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

---

## 9. [MEDIUM] Release signature does not bind bip39-standalone.html

- **Fingerprint:** `release_process.md:signature-omits-standalone-artifact`
- **Verdict:** `confirmed`
- **Overall Severity:** `medium`
- **Likelihood:** `low` — Substitution still requires the ability to attach the html release asset or to perform the hosted copy. The releaser's manual sha256 comparison of the GitHub copy uses an unsigned expected value and is not the consumer check. The consumer instructions and the hosted-copy step both omit that comparison, and neither step requires the gpg key.
- **Impact:** `high` — The substituted file is the offline page in which the operator enters a mnemonic and from which private keys are derived. The documented gpg check still succeeds.
- **Confidence:** `high` — The sign and verify operands are explicit in release_process.md, the gitignore entry and the test URL are in the repository, and a local clearsign of notes with no artifact digest verified with exit 0 while two different artifact digests were never passed to gpg.

### Description & Root Cause

The file a consumer opens is bip39-standalone.html. release_process.md runs python compile.py, compile.py writes that filename, and .gitignore excludes it, so the later git tag does not store those bytes. The procedure computes sha256sum of the file, clearsigns /tmp/signature.txt, and attaches the html and signature.txt.asc as separate release files. gpg --verify signature.txt.asc checks the clearsigned notes and has no html operand. A later releaser step downloads the GitHub copy and compares sha256 to an expected value; that comparison is not passed to gpg, the procedure does not require the digest inside the notes, and the hosted-copy step does not repeat it. readme.md tells the consumer to download the html from the releases and open it. Tests load src/index.html, so a passing suite does not identify the standalone bytes.

- **Root Cause:** The signed object, the tested document, and the git tag are all different objects from the gitignored standalone file that is attached and published by filename.
- **Intended Behavior:** The detached signature and the consumer verification command succeed only for the exact standalone bytes that were published, and they fail when those bytes differ. Any hosted copy is published only when those same bytes verify.

### Ordered Source Trace

1. `[entrypoint]` `release_process.md:19` (`release asset`) — The procedure attaches bip39-standalone.html by filename as its own release file. This step does not call gpg and does not require the key that clearsigned the notes.
2. `[propagation]` `release_process.md:7` (`standalone build`) — The attached file is produced by python compile.py, which the procedure runs after the test step and before the tag.
3. `[propagation]` `compile.py:45` (`artifact write`) — compile.py opens bip39-standalone.html for writing and writes the inlined page. Those are the bytes the release attaches.
4. `[propagation]` `.gitignore:2` (`git tag identity`) — bip39-standalone.html is gitignored, so the tag created by the procedure does not store the attached bytes.
5. `[propagation]` `tests/spec/tests.js:44` (`tested document`) — The suite sets the document URL to file:// of src/index.html, the path resolved on line 43. Line 333 loads that URL. The Firefox branch on line 51 uses http://localhost:8000. The suite does not open bip39-standalone.html.
6. `[propagation]` `release_process.md:12` (`clearsign`) — gpg --clearsign is invoked on /tmp/signature.txt. The html path and the sha256 from line 10 are not arguments.
7. `[propagation]` `release_process.md:21` (`documented verification`) — The verification command is gpg --verify signature.txt.asc. A good signature from that command does not identify the attached html bytes.
8. `[propagation]` `release_process.md:22` (`hosted copy`) — The procedure then publishes to hosted locations by example hostname, with no digest comparison and no signature check over the copied bytes.
9. `[sink]` `readme.md:14` (`consumer open`) — The consumer is told to open the downloaded bip39-standalone.html in a browser. That is the page that accepts a mnemonic. The readme gives no signature or digest check.

### Supporting Evidence

- `release_process.md:10` — sha256sum bip39-standalone.html is a separate step from the gpg command.
- `release_process.md:12` — The signed path is /tmp/signature.txt, the release notes.
- `release_process.md:19` — The html file is attached to the GitHub release independently of signature.txt.asc.
- `release_process.md:20` — The releaser downloads the html and compares sha256 to the expected value. This comparison does not call gpg.
- `release_process.md:21` — gpg --verify signature.txt.asc does not name bip39-standalone.html.
- `release_process.md:22` — The procedure publishes the file to hosted locations by example hostname, with no digest comparison.
- `.gitignore:2` — bip39-standalone.html is gitignored, so the release tag does not identify the artifact bytes.
- `compile.py:45` — compile.py writes bip39-standalone.html in the worktree.
- `tests/spec/tests.js:43` — parentDir resolves to src/index.html. Line 44 assigns that file URL, and line 333 loads it.
- `readme.md:11` — Consumers are directed to the GitHub release download of bip39-standalone.html.
- `readme.md:14` — The consumer is told to open that downloaded file in a browser.

### Conditions & Containment

- **authorization_role:** The party who attaches bip39-standalone.html or copies it to a hosted location is not required by the procedure to hold the gpg key that signed the notes.
- **data_state:** gpg --clearsign receives the notes file. The procedure does not pass the standalone digest or the html path into that command, and it does not require the digest to be written into the notes.
- **user_interaction:** A consumer follows readme.md, downloads the html from the release or a hosted copy, and opens it with a mnemonic.
- **system_configuration:** Publication follows release_process.md: manual GitHub release assets, a releaser sha256 comparison of the GitHub copy against an unsigned expected value, and an optional hosted copy.

### Bounded Reproduction & Observed Output

- **Principal / Attacker Perspective:** A publisher who can supply the html file at the attach step or the hosted-copy step, and who cannot produce a signature from the maintainer gpg key.
- **Payloads / Fixtures:**
  - `bip39-standalone-fixture-A`
  - `bip39-standalone-fixture-B`
  - `gpg --clearsign /tmp/signature.txt`
  - `gpg --verify signature.txt.asc`
- **Instructions:**
  1. Write dummy release notes that do not mention bip39-standalone.html and do not contain a digest.
  2. Run gpg --clearsign on those notes and write signature.txt.asc. The signed input is only the notes file, the same operand role as /tmp/signature.txt on release_process.md line 12.
  3. Hash two different dummy artifact bodies, bip39-standalone-fixture-A and bip39-standalone-fixture-B.
  4. Run gpg --verify signature.txt.asc, matching release_process.md line 21, without passing either artifact body.

**Observed Output:** gpg --verify signature.txt.asc exited 0 and reported a good signature from verifier-12-fixture. GnuPG printed: WARNING: not a detached signature; file 'signature.txt' was NOT verified! sha256 of bip39-standalone-fixture-A was 04ac3a8d69b29736319d3a13daa5a71ffd42af73928bf58c2a1d3411a7eedeb8 and sha256 of bip39-standalone-fixture-B was d54fc704e4fc0b281b2c48388dcfd4f6eb5ccfbff9d9bb4f5ba6afcba63b4803. Neither digest appeared in the clearsigned text, and neither artifact path was an argument to gpg.

### Source-Level Remediation

Detach-sign bip39-standalone.html, put that digest in the clearsigned notes, and make the consumer check gpg --verify bip39-standalone.html.asc bip39-standalone.html. Run the suite against the generated standalone file, or record the digest of the tested document beside the standalone digest. Before any hosted copy, verify the detached signature over the bytes to be published.

Proposed fix for `release_process.md`:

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

---

## 10. [MEDIUM] Elastos rows label BIP44 keys with the active BIP32 path

- **Fingerprint:** `src/js/index.js:calcAddressForELA.bip32-path-label`
- **Verdict:** `confirmed`
- **Overall Severity:** `medium`
- **Likelihood:** `low` — The operator must select Elastos and leave the default BIP44 tab. On BIP44 the readonly purpose and coin fields match the helper, and the segwit tabs return before a row is built.
- **Impact:** `high` — The Path column and the CSV path are stored with the address. Replaying the displayed BIP32 path from the same seed derives a different Elastos private key and address. The private key shown in the row still matches the BIP44 child, so a saved private key spends that address, while a restore from the displayed path does not.
- **Confidence:** `high` — indexText is assigned before the Elastos replacement and is not written again. The helper arguments are the BIP44 fields. A sandboxed same-curve derivation of the default label m/0/0 differed from getDerivedPrivateKey(seed, 2305, 0, 0, 0), which matched m/44'/2305'/0'/0/0.

### Description & Root Cause

Elastos address rows take their private key from libs.elastosjs.getDerivedPrivateKey(seed, coin, account, change, index). That call derives m/44'/coin'/account'/change/index, with purpose 44 hardcoded in the bundled library. indexText is assigned from getDerivationPath before the Elastos branch and is left unchanged when the branch replaces the address and keys. On the BIP44 tab the purpose and coin inputs are readonly, purpose stays 44, and selecting Elastos writes coin 2305, so the label matches the helper; account and change are read by both the label and the helper. On the BIP32 tab getDerivationPath returns the editable path field, whose initial value is m/0, so the row label is m/0/index while the address, private key, and the extended key written by displayBip32InfoForELA still come from the BIP44 helper. Stellar and ZooBC in the same function write indexText to the path they derive. calcForDerivationPath returns before building rows when a segwit tab is selected and networkHasSegwit() is false. The Elastos network entry has no p2wpkh or p2wpkhInP2sh parameters, so BIP49, BIP84, and BIP141 stop before this row.

- **Root Cause:** calcAddressForELA ignores the active derivation tab, and the Elastos branch does not update indexText after replacing the address and private key.
- **Intended Behavior:** The Path column and the CSV path show the path that produced the Elastos address. On the BIP32 tab the tool stops and tells the operator that Elastos derivation stays on the BIP44 path.

### Ordered Source Trace

1. `[entrypoint]` `src/js/index.js:2719` (`ELA onSelect`) — Selecting Elastos installs the Elastos network and coin type 2305. The handler does not restrict which derivation tab may be used.
2. `[propagation]` `src/js/index.js:1019` (`getDerivationPath BIP32`) — When the BIP32 tab is active, getDerivationPath returns the editable BIP32 path field.
3. `[propagation]` `src/js/index.js:1277` (`TableRow.calculateValues`) — indexText is that derivation path plus the row index. A hardened mark is appended only when the hardened-address checkbox is on.
4. `[sink]` `src/js/index.js:1523` (`TableRow Elastos branch`) — The branch replaces address, private key, and public key with calcAddressForELA and leaves indexText unchanged. The helper private-key call derives m/44'/coin'/account'/change/index.

### Supporting Evidence

- `src/js/index.js:3855` — calcAddressForELA passes the BIP44 coin, account, change, and row index to elastosjs.getDerivedPrivateKey. It does not read the BIP32 path.
- `src/js/index.js:3837` — displayBip32InfoForELA replaces the extended private and public keys using the BIP44 coin, account, and change fields after the generic BIP32 display.
- `src/index.html:534` — The BIP32 path field is editable and its initial value is m/0, which becomes the row label.
- `src/js/index.js:1615` — The Path cell is set from indexText.
- `src/js/index.js:2269` — The CSV export begins with a path column taken from those same cells.
- `src/js/index.js:580` — calcForDerivationPath returns when a segwit tab is selected and networkHasSegwit() is false, before address rows are built.
- `src/js/bitcoinjs-extensions.js:1845` — The Elastos network entry defines bip32 versions, pubKeyHash, scriptHash, and wif, and does not define p2wpkh or p2wpkhInP2sh.

### Conditions & Containment

- **user_interaction:** The operator selects Elastos and opens the BIP32 tab, with the path left at its initial value m/0 or replaced by another BIP32 path.
- **data_state:** A seed is present. calcAddressForELA and displayBip32InfoForELA derive from that seed.

### Bounded Reproduction & Observed Output

- **Principal / Attacker Perspective:** The operator selects Elastos, opens the BIP32 tab, and copies the Path column with the address. Restoring the displayed path from the same seed produces a different Elastos key.
- **Payloads / Fixtures:**
  - `BIP32 path m/0`
  - `Elastos derivation m/44'/2305'/0'/0/0`
- **Instructions:**
  1. Select Elastos and the BIP32 tab with the default path m/0.
  2. Read the address-row path text, which is the BIP32 field plus the row index.
  3. Compare that label with the BIP44 arguments passed to calcAddressForELA.

**Observed Output:** For the public BIP39 test seed of abandon x11 about with an empty passphrase, coin 2305, account 0, change 0, and index 0, the BIP32 row label is m/0/0. getDerivedPrivateKey(seed, 2305, 0, 0, 0) matches an explicit P-256 derivation of m/44'/2305'/0'/0/0 (private-key prefix 73779ab9fef6, address prefix EZSCocwg) and differs from a same-curve derivation of m/0/0 (private-key prefix 296966f124f7, address prefix Eb16kvNr). getBip32ExtendedPrivateKey for those BIP44 fields is the parent of that child, so the extended key and the address agree with each other and disagree with the path label. Coin type 0 yields the same helper key as 2305 because the library treats a zero coin as 2305; coin type 1 differs (prefix 31a0b7df8fea). Selecting Elastos writes 2305 into the readonly coin field, so the reachable mismatch is the BIP32 path label.

### Source-Level Remediation

When Elastos is selected outside the BIP44 tab, stop before replacing the extended key or the address row and tell the operator that Elastos derivation uses the BIP44 path. When it is selected on BIP44, set indexText to m/44'/coin'/account'/change/index after computing the address.

Proposed fix for `src/js/index.js`:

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

Proposed fix for `src/js/index.js`:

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

---

## 11. [MEDIUM] A rejected derivation path still supplies keys when more address rows are generated

- **Fingerprint:** `src/js/index.js:calcForDerivationPath:stale-bip32ExtendedKey`
- **Verdict:** `confirmed`
- **Overall Severity:** `medium`
- **Likelihood:** `low` — The wrong rows appear only after a prior successful derivation, a later rejected or throwing path, and a more-rows click whose start index parses as a number. An empty start box becomes NaN and derive throws instead, leaving the error visible and adding no address.
- **Impact:** `high` — The new rows are spendable keys from the previous path, labeled with the rejected path, and the validation error is cleared. Funds sent to those addresses are not recoverable under the path the table shows.
- **Confidence:** `high` — The page handlers calcForDerivationPath, showMore, TableRow, and hidePending kept the previous HDNode across the real validation result and derived the observed m/0/0 address from it. showMore performs no second path or extended-key check.

### Description & Root Cause

calcForDerivationPath clears the address table and the displayed extended-key fields before path validation. When validation fails, or when calcBip32ExtendedKey throws, the function leaves the previous bip32ExtendedKey in place. showMore does not revalidate the path or the extended key. With a numeric start index it derives rows from that previous key, labels them with the current path, and the last row clears the feedback line.

- **Root Cause:** bip32ExtendedKey is module state updated only by the assignment after findDerivationPathErrors returns false and calcBip32ExtendedKey returns. The validation return and a thrown deriveHardened call leave the previous node installed. clearDerivedKeys blanks only the extended-key text fields. showMore reads the stored node and the current path independently, and TableRow calls hidePending after the last row, which blanks the same feedback element used for the validation error.
- **Intended Behavior:** A path that fails validation or throws during derivation leaves no usable extended key. Generating more rows keeps the error visible and does not derive addresses for that path.

### Ordered Source Trace

1. `[entrypoint]` `src/js/index.js:165` (`init`) — The BIP32 path field is operator input. Each change calls calcForDerivationPath, which clears the address list at line 577 before the path is checked.
2. `[propagation]` `src/js/index.js:591` (`calcForDerivationPath`) — A failing findDerivationPathErrors result returns here without setting bip32ExtendedKey to null, so the previous extended key stays installed while the address table is empty.
3. `[propagation]` `src/js/index.js:593` (`calcForDerivationPath`) — bip32ExtendedKey is assigned only when calcBip32ExtendedKey returns. The bounds check uses greater-than 2^31, so m/2147483648' is accepted and deriveHardened throws Expected UInt31, got Number 2147483648 before the assignment completes.
4. `[sink]` `src/js/index.js:1569` (`showMore`) — displayAddresses builds TableRow objects from the existing bip32ExtendedKey. Each non-hardened row derives that key at line 1244, labels it with getDerivationPath at line 1277, and the last row calls hidePending at line 1538.

### Supporting Evidence

- `src/js/index.js:591` — The validation failure return does not set bip32ExtendedKey to null. After a successful m/0 derivation, path m/1/0wrong1/1 left the same extended-key object installed.
- `src/js/index.js:1548` — showMore contains no call to findDerivationPathErrors and does not test bip32ExtendedKey. With start index 0 it derived address 12CL4K2eVqj7hQTix7dM7CVHCkpP17Pry3, the m/0/0 address, under the label m/1/0wrong1/1/0.
- `src/js/index.js:1680` — hidePending sets the shared feedback element to an empty string and hides it. After the mislabeled rows were added, the invalid-character error was no longer shown.
- `src/js/index.js:1062` — The index bound is indexValue > Math.pow(2, 31). Path m/2147483648' therefore passes, and the thrown derivation leaves the previous extended key in place for a later more-rows click.

### Conditions & Containment

- **data_state:** A derivation has already succeeded, so bip32ExtendedKey points at an extended key, and the more-rows start box contains a number. An empty start box becomes NaN, derive throws Expected UInt32, got Number NaN, and no row is added.
- **user_interaction:** The operator then enters a path that findDerivationPathErrors rejects, or a path such as m/2147483648' that passes the checker and throws in deriveHardened, and clicks more rows.

### Bounded Reproduction & Observed Output

- **Principal / Attacker Perspective:** The operator changes the derivation path, sees a validation error, and uses the existing more-rows control with a start index to continue generating addresses.
- **Payloads / Fixtures:**
  - `000102030405060708090a0b0c0d0e0f`
  - `m/0`
  - `m/1/0wrong1/1`
  - `0`
- **Instructions:**
  1. Load the BIP32 test-vector seed and derive the default path so an extended key exists.
  2. Set the more-rows start index to 0.
  3. On the BIP32 tab, replace the path with m/1/0wrong1/1 and observe the invalid-character error and an empty table.
  4. Click more rows.

**Observed Output:** The extended key remained the m/0 key, while the extended-key fields stayed blank. Row start 0 derived address 12CL4K2eVqj7hQTix7dM7CVHCkpP17Pry3, the same address as m/0/0, and the row label was m/1/0wrong1/1/0. The next row was 13Q3u97PKtyERBpXg31MLoJbQsECgJiMMw, the m/0/1 address, labeled m/1/0wrong1/1/1. Both rows carried a private key. hidePending cleared the feedback text when the last new row finished. The same stale key remained when m/2147483648' threw Expected UInt31, got Number 2147483648, and more rows then labeled that m/0/0 address as m/2147483648'/0.

### Source-Level Remediation

Null the extended key before any return from calcForDerivationPath, keep it null when validation fails or derivation throws, and refuse showMore while the path is invalid or the extended key is absent.

Proposed fix for `src/js/index.js`:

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

---

## 12. [MEDIUM] Litecoin testnet prefix checkbox switches the network to mainnet

- **Fingerprint:** `src/js/index.js:litecoinUseLtubChanged.testnet`
- **Verdict:** `confirmed`
- **Overall Severity:** `medium`
- **Likelihood:** `low` — The operator must select Litecoin testnet and then toggle a checkbox that is presented as a prefix option. Selecting the coin alone leaves litecointestnet in place.
- **Impact:** `high` — The page still says Litecoin testnet while the address uses mainnet pubKeyHash 0x30 and the root key is an Ltpv or xprv. The same child key is encoded as a mainnet address and mainnet extended key, so it can be handled as disposable testnet material.
- **Confidence:** `high` — The handler assigns the two mainnet objects directly, and the sandboxed derivation showed both checkbox states replace the testnet address with the mainnet address while keeping the same child public key.

### Description & Root Cause

Litecoin and Litecoin testnet both reveal the Ltub prefix checkbox. The change handler always assigns the mainnet litecoin or litecoinXprv network, then re-derives from the seed. Litecoin testnet parameters are discarded on either checkbox state. The resulting address and extended key are mainnet values while the dropdown still says Litecoin testnet.

- **Root Cause:** litecoinUseLtubChanged does not look at the selected coin. Both branches assign a mainnet Litecoin network object, and the testnet onSelect is what had installed litecointestnet.
- **Intended Behavior:** The prefix checkbox changes only Litecoin mainnet extended-key version bytes. Litecoin testnet keeps litecointestnet parameters.

### Ordered Source Trace

1. `[entrypoint]` `src/js/index.js:3036` (`LTCt onSelect`) — Selecting Litecoin testnet assigns libs.bitcoin.networks.litecointestnet, sets the BIP44 coin type to 1, and reveals the same Ltub checkbox used by mainnet.
2. `[propagation]` `src/js/index.js:481` (`litecoinUseLtubChanged`) — Checking the box assigns libs.bitcoin.networks.litecoin. Clearing it assigns litecoinXprv. Neither branch restores litecointestnet.
3. `[sink]` `src/js/index.js:491` (`litecoinUseLtubChanged`) — seedChanged re-encodes the root key and addresses with the mainnet network that was just assigned. The coin dropdown is not changed.

### Supporting Evidence

- `src/js/index.js:484` — The checked branch assigns libs.bitcoin.networks.litecoin and does not consult the selected coin.
- `src/js/index.js:487` — The cleared branch assigns libs.bitcoin.networks.litecoinXprv. The handler never assigns litecointestnet.
- `src/js/bitcoinjs-extensions.js:1009` — litecointestnet uses pubKeyHash 0x6f. Its BIP32 versions on the preceding lines are the testnet pair 0x043587cf and 0x04358394.
- `src/js/bitcoinjs-extensions.js:413` — litecoinXprv uses pubKeyHash 0x30 with Bitcoin mainnet BIP32 versions 0x0488b21e and 0x0488ade4.
- `src/js/bip39-libs.js:1` — The bundled networks.litecoin object sets pubKeyHash 48 and BIP32 public version 27108450, the Ltub mainnet parameters.
- `src/js/index.js:3030` — Litecoin mainnet reveals the same checkbox container that Litecoin testnet reveals at line 3038.
- `src/index.html:401` — The checkbox is labeled as a choice between Ltpv/Ltub and xprv/xpub prefixes.

### Conditions & Containment

- **user_interaction:** The operator selects Litecoin testnet and toggles the prefix checkbox in either direction. Selecting the coin alone installs litecointestnet and does not apply the checkbox.
- **data_state:** A seed is present so seedChanged can re-derive. An empty seed makes fromSeedHex throw after the network variable has already been replaced.

### Bounded Reproduction & Observed Output

- **Principal / Attacker Perspective:** The operator believes the dropdown remains Litecoin testnet and toggles the prefix control. The next derivation is a mainnet address and mainnet extended key.
- **Payloads / Fixtures:**
  - `public BIP39 test seed 5eb00bbddcf069084889a8ab9155568165f5c453ccb85e70811aaed6f6da5fc19a5ac40b389cd370d086206dec8aa6c43daea6690f20ad3d8d48b2d2ce9e38e4`
  - `path m/44'/1'/0'/0/0`
- **Instructions:**
  1. Derive the public test seed at m/44'/1'/0'/0/0 with litecointestnet, then with litecoin, then with litecoinXprv.
  2. Compare the first address, pubKeyHash, and root-key prefix.

**Observed Output:** Testnet produces mkpZhYtJu2r87Js3pDiWJDmPte2NRZ8bJV with pubKeyHash 111 and root prefix tprv. Both checkbox assignments produce LQXZfi7AAfevb15bGnjRkKcqErnwc4SVq5 with pubKeyHash 48. The checked network uses BIP32 public version 27108450 and root prefix Ltpv. The cleared network uses BIP32 public version 76067358 and root prefix xprv. The child public key is identical on all three networks, and neither mainnet network remains testnet.

### Source-Level Remediation

If the selected coin is Litecoin testnet, assign litecointestnet and do not apply litecoin or litecoinXprv. Apply those mainnet objects only when the selected coin is Litecoin. Then call adjustNetworkForSegwit so a BIP49 or BIP84 tab keeps the segwit parameters and bech32 prefix of that base network. Re-derive with seedChanged. Do not call rootKeyChanged: it checks the displayed key's existing version bytes against the new network and rejects the key.

Proposed fix for `src/js/index.js`:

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
