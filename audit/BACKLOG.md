# Proposed Backlog Issues: `mikeyb/bip39`

- **Source Ref:** `master` @ `f9de333556be55c44da58aeea4980a0dd10c9c5e`
- **Deliverable Branch:** `audit/2026-12`
- **Allowed Labels:** `security`, `deps`, `coins`, `feature`, `perf`, `ux`, `tests`, `ci`, `docs`, `release`
- **Release Milestones:** `v0.6.0-security` (immediate security fixes on current tree), `v0.7.0-modernize` (modern `@scure`/`@noble` stack, coin slim-down, custom SLIP-44, Taproot, reproducible Vite single-file build), `v0.8.0-quality` (Vitest/Playwright CI, accessibility, UX polish), `v1.0.0-release` (automated signed releases, docs, license notices).

## Milestone Roadmap Summary

| Milestone | Focus | Issue IDs |
|---|---|---|
| `v0.6.0-security` | Patch all 17 confirmed security findings + client-side hardening | `ISSUE-01` .. `ISSUE-18` |
| `v0.7.0-modernize` | Slim coin list, `@scure`/`@noble` migration, custom SLIP-44, Taproot BIP86, Vite single-file | `ISSUE-19` .. `ISSUE-24` |
| `v0.8.0-quality` | Vitest vectors, Playwright offline E2E, GitHub Actions CI, WCAG 2.1 AA, UX cleanup, optional SOL | `ISSUE-25` .. `ISSUE-30` |
| `v1.0.0-release` | Reproducible signed release pipeline, updated README/docs, license & attribution notices | `ISSUE-31` .. `ISSUE-33` |

## Milestone 1: `v0.6.0-security` (Confirmed Audit Findings & Client Hardening)

---

### ISSUE-01: [HIGH] Unvalidated custom PBKDF2 rounds silently become 1 or 1000 iterations

- **Labels:** `security`
- **Priority:** `P0`
- **Suggested Milestone:** `v0.6.0-security`
- **Dependencies:** None
- **Audit Fingerprint:** `bip39.pbkdf2.unvalidated-iteration-count`

**Description:**
The iteration count used for BIP39 seed stretching is the global PBKDF2_ROUNDS string taken from the entropy-panel select or its custom field and passed straight into sjcl.misc.pbkdf2. The library replaces a falsy count with 1000 and then loops while i < count, so an empty custom field, numeric 0, null, or undefined performs 1000 HMAC-SHA512 iterations, while the strings custom and 0 perform the initial HMAC once and skip the loop. Mnemonic's constructor writes the select's current value back into that same global the first time a language is constructed. English is constructed at page load, so a positive custom integer still stretches correctly for English-only use. After Custom is selected, the first uncached language replaces a count such as 5000 or 2048 with the string custom, and toSeed then performs one iteration while the custom field still shows the entered number. The incompatibility banner is updated only in pbkdf2RoundsChanged, before that constructor runs, and it uses loose equality with 2048, so after that overwrite a custom field of 2048 leaves the banner hidden while the seed is the one-iteration seed. Preset 2048 still matches the published BIP39 test vector. Selecting Custom does not change an English-only positive integer. An empty custom field yields the 1000-iteration seed and the string 0 yields the 1-iteration seed. The page derives addresses from the seed toSeed actually returns.

**PoC / Reproduction:**
- **Payloads:** `abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about`, `TREZOR`, `custom`, `<empty>`, `0`, `00`, `abc`, `5000`, `2048`, `4096`
- **Steps:** Load the page, enable Show entropy details, and choose Custom PBKDF2 rounds. Enter the official 12-word abandon mnemonic and passphrase TREZOR. Clear the custom field and compare the displayed seed with PBKDF2-HMAC-SHA512 at 1000 iterations. Enter 0 and compare it with 1 iteration. Enter 5000 and, while the language stays English, compare it with 5000 iterations. Set the custom field to 5000 or 2048, then choose a mnemonic language that has not been constructed. The page translates the phrase before toSeed, so the displayed seed is one iteration of the translated phrase rather than the count in the field. Paste the English abandon phrase back without changing rounds: English is already cached, the global stays the string custom, and the displayed seed matches the 1-iteration English seed. With the field left at 2048, the incompatibility banner stays hidden.
- **Observed Result:** String and numeric 2048 each made 2048 HMAC-SHA512 calls and matched the published TREZOR seed c55257c360c07c72029aebc1b53c05ed0362ada38ead3e3e9efa3708e53495531f09a6987599d18264c1e1c92f2cf141630c7a3c4ab7c81b2f001698e7463b04 and Node crypto.pbkdf2Sync. The string 4096 made 4096 calls and the string 5000 made 5000 calls, each matching Node at that count. The count custom made 1 call and matched the 1-iteration seed prefix 93b97bc5354ec701. An empty string, numeric 0, null, and undefined each made 1000 calls and matched the 1000-iteration seed prefix 68124db554a3e7ba. The strings 0, 00, and abc each made 1 call and matched the 1-iteration seed. After the count was 5000, constructing Mnemonic while the select value was custom replaced it with custom, and toSeed on the new mnemonic and on the cached English mnemonic performed 1 iteration. With the custom value 2048, loose equality hid the incompatibility banner and that banner was not recomputed after construction; the seed then matched 1 iteration rather than 2048. A negative count threw before any HMAC call and produced no seed. A custom count of 5000 used while English was already cached matched the 5000-iteration seed.

**Smallest Fix:**
Parse the rounds control into a positive integer and store that integer in PBKDF2_ROUNDS. Delete the Mnemonic constructor read of .pbkdf2-rounds, which is the only startup write today, so constructing another language cannot replace the integer with the string custom. Read the custom field or the selected preset at the end of init and again inside calcBip32RootKeyFromSeed before toSeed. Reject an empty, zero, negative, or non-numeric value before PBKDF2: set the global to null, null seed, bip32RootKey, and bip32ExtendedKey, and clear the displayed seed, addresses, extended keys, BIP49 and BIP84 account keys, and BIP85 field. Keep the custom input's hidden-class toggle. Return before calcForDerivationPath when derivation was rejected or the root key is null, so displayBip32Info cannot write a stale seed back. In sjcl, default the count only when it is undefined, require a finite integer of at least 1, and throw with new sjcl.exception.invalid. The current throw omits new, so the method returns undefined and that undefined is what is thrown.

Target `src/js/jsbip39.js`:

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

Target `src/js/index.js`:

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

Target `src/js/sjcl-bip39.js`:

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

**Acceptance Criteria:**
- [ ] Selecting `Custom` with blank, `0`, negative, non-numeric, or decimal input clears derived seed/keys/addresses and shows an inline validation error.
- [ ] Constructing a new `Mnemonic(language)` never mutates `PBKDF2_ROUNDS`.
- [ ] Incompatibility warning banner reflects actual rounds used; `sjcl.misc.pbkdf2` defaults only on `undefined` and throws `new sjcl.exception.invalid` on invalid counts.
- [ ] Unit/regression tests cover `custom`, `""`, `0`, `00`, `abc`, `2048` + language switch, and `5000`.

---

### ISSUE-02: [HIGH] Elastos rows keep the account-0 address when the BIP44 account changes

- **Labels:** `security`, `coins`
- **Priority:** `P0`
- **Suggested Milestone:** `v0.6.0-security`
- **Dependencies:** None
- **Audit Fingerprint:** `coin-encoder/elastos-address-not-bound-to-account`

**Description:**
On the default BIP44 tab, an Elastos row derives its private key at m/44'/coin'/account'/change/index and its address and public key at m/44'/2305'/0'/change/index. With the phrase abandon abandon ability, account 0 and coin 2305 match the repository vector: address EMccDcsn3SwPDcfeQMf3w7utqi8ioWYtkg, public key 02c936d5025b06acc283bf9562700279fd1ea3ce7ee204afca0c07be77bc3b4822, and private key 608f7e64b46a1df51ba6b5b38b0599196afd1f36572b1ec696d7aae65d05045d belong to one key. Account 1 keeps that address and public key, while its private key is the key for ELFkmhJdwpsLEqLfwFufUkdKyC5EYgfzPm. The path label still includes the selected account. The account extended public key from getAccountExtendedPublicKey(seed, coin, account) derives the private key's address, which is a different address from the row. Selecting Elastos writes 2305 into the readonly coin field, so the operator-reachable split is a non-zero account. A direct call with coin 118 at account 0 keeps the coin-2305 address and moves the private key to EZg4QfqizzrnfdNdsDs8TL2GdiYxwoXe8H. Coin type 0 stays on one key in the current helper because the master key defaults to 2305 and getDerivedPrivateKey replaces a falsy coinType with 2305. Comparable BIP44 tools are expected to keep the address and private key in one row on a single derivation.

**PoC / Reproduction:**
- **Payloads:** `abandon abandon ability`, `BIP44 account 1`, `BIP44 coin 2305`
- **Steps:** Derive the BIP39 seed of abandon abandon ability with PBKDF2-HMAC-SHA512, 2048 rounds, and an empty passphrase. Call getDerivedPublicKey(getMasterPublicKey(seed), 0, 0) and getAddress on that public key, and call getDerivedPrivateKey(seed, 2305, 1, 0, 0). Derive the compressed-public-key address of the account-1 private key and compare it with the address returned for the master public key. Also derive change/index from getAccountExtendedPublicKey(seed, 2305, 1).
- **Observed Result:** Account 0 and coin 2305 matched address EMccDcsn3SwPDcfeQMf3w7utqi8ioWYtkg, public key 02c936d5025b06acc283bf9562700279fd1ea3ce7ee204afca0c07be77bc3b4822, and private key 608f7e64b46a1df51ba6b5b38b0599196afd1f36572b1ec696d7aae65d05045d. Account 1 kept that address and public key. The account-1 private key b75163119a5a8127a02bf60db7c92a729d539c6f1f5987dcef2404e93b83343f has compressed address ELFkmhJdwpsLEqLfwFufUkdKyC5EYgfzPm. Deriving from getAccountExtendedPublicKey(seed, 2305, 1) produced that same address and public key. A direct call with coin 118 at account 0 kept the coin-2305 address, and the private key's address was EZg4QfqizzrnfdNdsDs8TL2GdiYxwoXe8H. Coin 0 kept the account-0 match. Account 0 at index 1 stayed internally matched, while account 1 at change 1 still paired an account-0 address with the account-1 private key.

**Smallest Fix:**
Derive the Elastos public key from getAccountExtendedPublicKey for the same coin and account used for the private key, then append the same change and index. That derivation reproduced the published account-0 vector and made account 1's address equal the address of the displayed private key. Add a regression for both rows. The reachable mismatch is the account field because the coin input is readonly and Elastos selection sets 2305. In the vendored helper, keep a literal coin type of 0: getAccountExtendedPublicKey passes 0 through, while getDerivedPrivateKey uses coinType||2305. Applying only the account-xpub change to coin 0 produced address ETFq1m1KqHAUurRGL5MqFzbcHA86PXXNTV while the private key stayed on EMccDcsn3SwPDcfeQMf3w7utqi8ioWYtkg.

Target `src/js/index.js`:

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

**Acceptance Criteria:**
- [ ] `calcAddressForELA` derives `publicKey` from `getAccountExtendedPublicKey(seed, coin, account)` rather than master account 0.
- [ ] Account `0` and Account `>= 1` addresses match the address derived from the row's displayed private key.
- [ ] Regression test verifies ELA account `0` and account `1` key/address consistency (prior to optional ELA coin removal in `v0.7.0-modernize`).

---

### ISSUE-03: [HIGH] Segwit encoding replaces coin-specific addresses for coins that borrow Bitcoin network parameters

- **Labels:** `security`, `coins`
- **Priority:** `P0`
- **Suggested Milestone:** `v0.6.0-security`
- **Dependencies:** None
- **Audit Fingerprint:** `coin-encoder/segwit-replaces-coin-address`

**Description:**
TableRow.calculateValues writes the coin address for Ethereum-family coins, Ripple, Jingtum, CasinoCoin, Bitcoin Cash, and Simple Ledger, then the BIP49, BIP84, and BIP141 block overwrites only that address. networkHasSegwit() returns true because those coins use libs.bitcoin.networks.bitcoin, or leave that default network in place, and the Bitcoin network object defines p2wpkh and p2wpkhInP2sh. The coin property segwitAvailable:false is stored on Ethereum Classic and several other entries and is never read, and Ethereum does not set it. The sandboxed bundled libraries reproduced the BIP44 test vectors and then the same fromOutputScript write: the BIP84 rows display bc1 addresses while the coin private key and its own address remain the earlier values. BIP49 does the same replacement with a Bitcoin P2SH address. Stellar, Nano, RSK, and ZooBC use network objects without p2wpkh, so calcForDerivationPath returns before this write. Account encoders that run after the segwit block, including EOS, assign their own address again and are outside this displayed-address replacement. Comparable offline derivation tools are expected to keep each coin's address encoding on that coin's key; this path does not.

**PoC / Reproduction:**
- **Payloads:** `abandon abandon ability`, `m/84'/60'/0'/0/0`, `m/84'/61'/0'/0/0`, `m/84'/144'/0'/0/0`, `m/84'/145'/0'/0/0`, `m/49'/60'/0'/0/0`, `PBKDF2-HMAC-SHA512 2048 rounds, empty passphrase`
- **Steps:** Derive the BIP39 seed of the phrase abandon abandon ability with PBKDF2-HMAC-SHA512, 2048 rounds, and an empty passphrase, using the bundled bitcoinjs, ethereumjs-util, bchaddrjs, and ripple alphabet code. On libs.bitcoin.networks.bitcoin at m/44'/60'/0'/0/0, confirm the Ethereum address is 0xe5815d5902Ad612d49283DEdEc02100Bd44C2772 and the hex private key is the tests.js vector. Switch the network to bitcoin.p2wpkh and derive m/84'/60'/0'/0/0, m/84'/61'/0'/0/0, m/84'/144'/0'/0/0, and m/84'/145'/0'/0/0. Apply the coin encoder first, then the TableRow p2wpkh fromOutputScript assignment. On bitcoin.p2wpkhInP2sh, derive m/49'/60'/0'/0/0 and apply the Ethereum encoder followed by the nested P2SH fromOutputScript assignment.
- **Observed Result:** The BIP44 Ethereum address and private key match tests.js, and the BIP44 Bitcoin Cash cashaddr is bitcoincash:qzlquk7w4hkudxypl4fgv8x279r754dkvur7jpcsps. On BIP84 the displayed addresses are bc1q0pmcxkhf0y0qrrqsctc0kdvfcjcmjzpunnazpf, bc1qp82x5v6yyu20qklfatqc0z6m0yc05qtsanez0m, bc1qq4c8a2wtdyxxyantsh6fuy7dhufhhazyjhwwg5, and bc1qwqjlydfhjrytafxlygy8yh34pl8qkqyk56aydf. The coin addresses replaced by those strings are 0xb8b1a2fDb317e3f0aF7F814418101E1a158BB057, 0x9428ddEB6675925aB2E695F86Fc0eab761d51058, rVm9NYaSHC1M24npbjqzh9r9Th9Px4uxp, and bitcoincash:qpcztu34x7gv304ymu3qsuj7x58uuzcqjcq6ylyp8y. The Ethereum and Ethereum Classic private keys remain 0x hex and the Ripple and Bitcoin Cash private keys remain their coin encodings. On BIP49 the Ethereum address 0x6Bc0C1d7b88697eD99468bb0cbc6E73855a7D477 is replaced by 3Jyu289JLbamBpzChCnTNiKnCSgoJ1w43y. networkHasSegwit stays true for both the Bitcoin network and its p2wpkh child.

**Smallest Fix:**
Make networkHasSegwit return false when the selected coin sets segwitAvailable to false or uses a non-Bitcoin account encoding. calcForDerivationPath then shows the segwit tabs as unavailable and returns before TableRow, so the generic fromOutputScript write does not replace the coin address. The flag check alone does not cover Ethereum, Ripple, or Bitcoin Cash, because those entries do not set segwitAvailable.

Target `src/js/index.js`:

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

**Acceptance Criteria:**
- [ ] `networkHasSegwit()` returns `false` for all EVM, RSK, XRP-family, BCH, SLP, TRX, HNS, XLM, NANO, NAS, ZBC, EOS/FIO, Cosmos-family, XWC, and ELA coins.
- [ ] Selecting BIP49/BIP84/BIP141 while any non-SegWit coin is active shows the unavailable notice and clears/suppresses Bitcoin SegWit address output.
- [ ] Regression tests verify ETH, ETC, XRP, and BCH show unavailable on BIP49/BIP84.

---

### ISSUE-04: [HIGH] VM setup script executes remote installers with no digest check

- **Labels:** `security`, `ci`
- **Priority:** `P0`
- **Suggested Milestone:** `v0.6.0-security`
- **Dependencies:** None
- **Audit Fingerprint:** `dev_env_setup.sh:unverified-remote-exec`

**Description:**
dev_env_setup.sh is the repository's Ubuntu VM setup script. After the operator types virtualmachine, it pipes https://dl-ssl.google.com/linux/linux_signing_key.pub to sudo apt-key add, adds Google's Chrome apt repository, and installs the unversioned package google-chrome-stable as root. It pipes https://raw.githubusercontent.com/nvm-sh/nvm/v0.36.0/install.sh to bash, runs nvm install node, and runs npm install for jasmine and selenium-webdriver with no version and no integrity flag. It downloads geckodriver v0.29.0 and chromedriver 88.0.4324.96 and extracts both into $HOME/.bin, which the script appends to PATH, with no digest check. The file contains no sha256sum, gpg, integrity, set -e, or pipefail. The virtualmachine prompt does not inspect downloaded bytes. tests/package-lock.json records integrity hashes for jasmine 3.9.0 and selenium-webdriver 3.6.0, but the script never runs npm ci, so those hashes are not on this path. release_process.md hashes and signs the release output; neither it, readme.md, nor compile.py invokes this script, and compile.py reads only local files.

**PoC / Reproduction:**
- **Payloads:** `echo UNVERIFIED_BODY_RAN`, `https://dl-ssl.google.com/linux/linux_signing_key.pub`, `https://raw.githubusercontent.com/nvm-sh/nvm/v0.36.0/install.sh`, `https://github.com/mozilla/geckodriver/releases/download/v0.29.0/geckodriver-v0.29.0-linux64.tar.gz`, `https://chromedriver.storage.googleapis.com/88.0.4324.96/chromedriver_linux64.zip`, `google-chrome-stable`, `node`, `jasmine`, `selenium-webdriver`
- **Steps:** Read dev_env_setup.sh lines 27 through 52 and note each curl, wget, nvm, apt-get, and npm command. Confirm the file contains no sha256sum, gpg, integrity argument, set -e, or pipefail. With networking disabled, pipe the dummy body echo UNVERIFIED_BODY_RAN to bash and observe that marker on stdout. Do not execute dev_env_setup.sh and do not fetch the remote URLs.
- **Observed Result:** The read-only scan of dev_env_setup.sh recorded integrity_token_present false, set_e false, and pipefail false. The only cd is line 44, after the bash pipeline at line 35. Piping echo UNVERIFIED_BODY_RAN to bash printed UNVERIFIED_BODY_RAN and exited 0. The real script was not executed and the remote URLs were not fetched. release_process.md, readme.md, and compile.py do not mention dev_env_setup.sh, and compile.py contains no URL.

**Smallest Fix:**
Save each installer, key, and driver to a file and require a 64-hex sha256 before apt-key add, bash, tar, or unzip, so an unreviewed placeholder stops the script. Keep the Chrome apt source and apt-get update at lines 30-31, then install the exact Chrome version. After the checked nvm installer, load nvm.sh and bash_completion the way lines 38-40 do, without nounset, then install the exact Node version. NODE_VERSION must be a release whose npm can install tests/package-lock.json (lockfileVersion 2). From tests/, run npm ci so the lockfile integrity hashes for jasmine 3.9.0 and selenium-webdriver 3.6.0 are applied, and link that jasmine binary into $HOME/.bin, which line 20 already places on PATH.

Target `dev_env_setup.sh`:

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

**Acceptance Criteria:**
- [ ] `dev_env_setup.sh` runs under `set -eo pipefail`, downloads each key/installer/driver to disk, and verifies a reviewed 64-hex SHA-256 digest before `apt-key add`, `bash`, `tar`, or `unzip`.
- [ ] Floating `google-chrome-stable` and `nvm install node` targets are replaced with explicit pinned versions and `npm ci` against `tests/package-lock.json`.
- [ ] Reviewed real checksums replace placeholders (or script is retired cleanly once Vite + GitHub Actions CI lands in `v0.8.0-quality`).

---

### ISSUE-05: [HIGH] BIP85 index and byte length accept a numeric prefix and derive a different child

- **Labels:** `security`
- **Priority:** `P0`
- **Suggested Milestone:** `v0.6.0-security`
- **Dependencies:** None
- **Audit Fingerprint:** `src/js/index.js:calcBip85:parseInt-prefix`

**Description:**
The BIP85 index and byte-length controls are plain text. calcBip85 reduces each with parseInt radix 10, which keeps a leading integer and discards the rest of the field. When that integer is still a legal BIP85 index, or a hex byte length in 16..64, the library derives it and the child secret is written to the BIP85 output. The typed field is not replaced, so the secret shown is the child of a different index or length than the full field denotes. The value 0x10 selects index 0, the same child as the default index. Language and mnemonic length are select values, not this free-text path. An empty or negative index is rejected after parsing and the output is cleared.

**PoC / Reproduction:**
- **Payloads:** `install scatter logic circle pencil average fall shoe quantum disease suspect usage`, `0`, `0x10`, `1.5`, `1e2`, `32abc`
- **Steps:** Enter the official BIP85 test mnemonic and enable BIP85 with English and 12 words. Set the index to 0 and read the child mnemonic. Change the index to 0x10 and read the child again. Change the index to 1.5 and compare it with index 1. Change the index to 1e2 and compare it with index 1 and index 100. Switch the application to hex, set bytes to 32abc, and compare the entropy with bytes 32.
- **Observed Result:** Index 0 produced girl mad pet galaxy egg matter matrix prison refuse sense ordinary nose, matching a direct BIP85 index-0 derivation. Index 0x10 stayed 0x10, parsed to 0, and produced that same mnemonic; it did not match a direct index-16 derivation. Index 1.5 stayed 1.5, parsed to 1, and produced mystery car occur shallow stable order number feature else best trigger curious. Index 1e2 stayed 1e2, parsed to 1, and matched index 1 rather than index 100. Bytes 32abc stayed 32abc, parsed to 32, and matched the 64-hex-character entropy of a 32-byte derivation. Blank and negative indexes raised BIP85: BIP39 invalid index and cleared the child field.

**Smallest Fix:**
Accept only a canonical decimal integer. Bind the BIP85 index to 0..2147483647 and, in the hex branch, the byte length to 16..64. Write that integer back to the field before deriving so the displayed field is the value that was derived. Keep the existing catch, which clears the BIP85 output when parsing throws.

Target `src/js/index.js`:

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

**Acceptance Criteria:**
- [ ] BIP85 index accepts canonical whole decimal integers `0..2147483647` only; hex (`0x10`), floats (`1.5`), scientific notation (`1e2`), and trailing junk (`32abc`) throw validation errors and clear output.
- [ ] BIP85 byte length accepts canonical integers `16..64` only.
- [ ] Validated canonical integer is written back to the input before derivation.

---

### ISSUE-06: [MEDIUM] NFC Korean mnemonics are rejected against the English wordlist

- **Labels:** `security`
- **Priority:** `P1`
- **Suggested Milestone:** `v0.6.0-security`
- **Dependencies:** None
- **Audit Fingerprint:** `bip39.mnemonic.membership-before-nfkd`

**Description:**
BIP39 Korean words are stored in NFKD jamo, and every one of the 2048 entries differs from its NFC form. findPhraseErrors NFKD-normalizes the phrase before the membership test, but the language used for that test is chosen by getLanguageFromPhrase from the raw phrase. NFC Hangul matches no wordlist, every language scores zero, and the zero-score tie returns english because it is the first key. The normalized jamo are then looked up in the English list, so a valid Korean mnemonic is reported as an unknown word with an English suggestion. The same NFC string stretches to the correct 2048-iteration BIP39 seed, and the tool accepts the phrase when it is already in the wordlist's NFKD form.

**PoC / Reproduction:**
- **Payloads:** `5a5a5a5a5a5a5a5a5a5a5a5a5a5a5a5a`
- **Steps:** Build the Korean mnemonic for 16 bytes of 0x5A with the Korean wordlist and the BIP39 checksum, then NFC-normalize that sentence. Pass the NFC sentence to findPhraseErrors while the phrase field still holds the NFC sentence, and record the detected language. NFKD-normalize the same sentence, run findPhraseErrors again, and compare Mnemonic.toSeed of the NFC sentence at 2048 iterations with PBKDF2-HMAC-SHA512 of the NFKD sentence.
- **Observed Result:** The NFC sentence was detected as english and findPhraseErrors returned "비닐 not in wordlist, did you mean able?". The NFKD sentence was detected as korean and accepted. toSeed of the NFC sentence matched the 2048-iteration BIP39 seed of the NFKD sentence, including Node crypto.pbkdf2Sync SHA-512 and 2048 HMAC-SHA512 calls. The same english detection and rejection happened for all 30 distinct 16-byte NFC Korean mnemonics. The unmatched NFKD word was passed to console.log. location.hash #korean left the detection as english.

**Smallest Fix:**
NFKD-normalize the phrase at the start of getLanguageFromPhrase, before splitting and scoring. If the best score is still zero, return an empty language so getLanguage can apply the URL hash or the explicit English default instead of a zero-score tie, and warn on multiple languages only when that score is positive. convertPhraseToNewLanguage must return the original phrase when the detected language or the URL language is missing, and must index the NFKD form: an empty key makes WORDLISTS[language] undefined and throws, and raw NFC syllables are absent from the Korean list. showWordIndexes must NFKD-normalize before indexOf, because phraseChanged calls it after a now-accepted NFC Korean phrase and would otherwise record -1 for every word. Remove the console.log of the unmatched token.

Target `src/js/index.js`:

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

Target `src/js/index.js`:

```javascript
            if (WORDLISTS[language].indexOf(word) == -1) {
                var nearestWord = findNearestWord(word);
                return word + " not in wordlist, did you mean " + nearestWord + "?";
            }
```

Target `src/js/index.js`:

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

Target `src/js/index.js`:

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

**Acceptance Criteria:**
- [ ] `getLanguageFromPhrase`, `convertPhraseToNewLanguage`, and `showWordIndexes` NFKD-normalize phrases before splitting and wordlist lookup.
- [ ] Zero-score ties no longer fall back to `english` when an explicit `#korean` (or other) language hash is set.
- [ ] NFC Korean mnemonics produce the identical BIP39 seed as NFKD Korean mnemonics; unmatched tokens are not logged to `console.log`.

---

### ISSUE-07: [MEDIUM] Ripple, Jingtum, and CasinoCoin private-key converters slice BIP38 ciphertext into a different scalar

- **Labels:** `security`, `coins`
- **Priority:** `P1`
- **Suggested Milestone:** `v0.6.0-security`
- **Dependencies:** None
- **Audit Fingerprint:** `coin-encoder/base58-priv-slice-non-wif`

**Description:**
XRP, SWTC, and CSC rows base58-decode the current private-key string with the Bitcoin alphabet and return hex.slice(2, 66). A checksum-valid WIF round-trips to the 32-byte scalar and matches the repository vectors. When the BIP38 checkbox is set, TableRow rebuilds an uncompressed ECPair and libs.bip38.encrypt replaces the WIF with a 6P ciphertext before those branches run. For the XRP test phrase and password dummy-password the ciphertext was 58 characters beginning with 6P, and the sliced field was a different 64-hex value from the real scalar, in the same shape as a normal Ripple secret in this tool. The address beside it was rn91sgegnudcdgv42kEdF8noVpy9KmYYBA, the ripple encoding of the real uncompressed key. The sliced scalar encodes to rBrBD6b98azMPUxSR1Ni1hWR9thA3zehSd. convertJingtumPriv and convertCasinoCoinPriv use the same slice and returned the same hex for this ciphertext. The NA placeholder used for an extended public key decodes to cb. A WIF whose last character was changed still returned the original scalar; that altered string failed the base58 checksum.

**PoC / Reproduction:**
- **Payloads:** `ill clump only blind unit burden thing track silver cloth review awake useful craft whale all satisfy else trophy sunset walk vanish hope valve`, `dummy-password`, `XRP - Ripple`
- **Steps:** Derive m/44'/144'/0'/0/0 from the BIP39 seed of the XRP test phrase and confirm convertRipplePriv of its WIF equals the test scalar. Build the uncompressed ECPair, BIP38-encrypt the scalar with password dummy-password and the compressed flag false, then pass the ciphertext to convertRipplePriv. Compare the sliced hex with the real scalar and with the ciphertext, and compare the ripple encoding of the uncompressed address with the compressed test address.
- **Observed Result:** The WIF path matched address rLTFnqbmCVPGx6VfaygdtuKWJgcN4v1zRS and scalar a869f16215c3cd7b6c5f448344bc8688cba70b734bbe189b2c48098a2c15dd53. The WIF decoded to 38 bytes and its checksum was valid. libs.bip38.encrypt of the uncompressed scalar with password dummy-password and compressed false returned 6PRNgWUP5G2MrcJ1QeuW1UwuUqyeCZw6skD8t6CMNh5BcsXPCPv4JhaWcq, 58 characters with prefix 6P and 43 decoded bytes. convertRipplePriv returned 42c05ff1644b544f2cf88fe87f39775c2f8275b21cfb666dcf6543b2979345cd. convertJingtumPriv and convertCasinoCoinPriv returned that same hex. The uncompressed address was rn91sgegnudcdgv42kEdF8noVpy9KmYYBA and the compressed address remained rLTFnqbmCVPGx6VfaygdtuKWJgcN4v1zRS. An uncompressed ECPair of the sliced hex encoded to rBrBD6b98azMPUxSR1Ni1hWR9thA3zehSd. convertRipplePriv, convertJingtumPriv, and convertCasinoCoinPriv of NA each returned cb. SWTC m/44'/315'/0'/0/0 and CSC m/44'/359'/0'/0/0 WIF conversions matched their test vectors. Changing the WIF last character to L2s5uTtxHbD7YSj87pSJjMgECUiuAt2b3Yv2qjAYmMtC4zCwga2k still returned the original scalar, and that string failed the base58 checksum.

**Smallest Fix:**
When the row has a private key and BIP38 is off, format the XRP, SWTC, and CSC private key with keyPair.d.toBuffer(32).toString('hex') and do not call the base58 slice. When BIP38 is on, leave the 6P ciphertext in place; when the key is neutered, leave NA in place. The address conversion stays. The existing WIF vectors remain the published 64-hex scalars, and a BIP38 row keeps the 6P string beside the uncompressed address of that same key.

Target `src/js/index.js`:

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

**Acceptance Criteria:**
- [ ] XRP, SWTC, and CSC format non-BIP38 private keys directly from `keyPair.d.toBuffer(32).toString('hex')` instead of slicing Base58-decoded WIF strings.
- [ ] When BIP38 is enabled, the `6P...` ciphertext is preserved intact; neutered (`xpub`) rows preserve `NA`.

---

### ISSUE-08: [MEDIUM] BCH, SLP, Handshake, and Tron keep the previously selected network

- **Labels:** `security`, `coins`
- **Priority:** `P1`
- **Suggested Milestone:** `v0.6.0-security`
- **Dependencies:** None
- **Audit Fingerprint:** `coin-encoder/unbound-network-version`

**Description:**
networkChanged calls the selected coin's onSelect and then derives keys with the outer network object. Its local network variable is only the coin entry. Bitcoin Cash, Simple Ledger Protocol, Handshake, and Tron update the coin type and, for the first two, reveal the address-format radios, while leaving that outer network unchanged. Version bytes written by the previous coin therefore remain the encoding parameters. The page initializes network to Bitcoin, so choosing one of these four coins first still matches the existing Bitcoin Cash tests. After Litecoin or Dogecoin, legacy Bitcoin Cash and Simple Ledger Protocol addresses and WIF values use the previous coin's version bytes, and cashaddr, BitPay, and SLP conversion reject that address. Handshake rebuilds its address from the public key, and Tron rebuilds its address at version 0x41 and its hex private key. Both still display the previous coin's extended-key prefix, and Handshake also keeps that coin's WIF. displayBip32Info writes the root key before address formatting, so the stale prefix is already shown when conversion throws and the address row is omitted. The other coin handlers in this file assign a network object before encoding, which is the version-byte binding BIP32 tools apply to the selected coin.

**PoC / Reproduction:**
- **Payloads:** `5eb00bbddcf069084889a8ab9155568165f5c453ccb85e70811aaed6f6da5fc19a5ac40b389cd370d086206dec8aa6c43daea6690f20ad3d8d48b2d2ce9e38e4`, `m/44'/145'/0'/0/0`, `abandon abandon ability`, `LTC - Litecoin`, `DOGE - Dogecoin`, `BCH - Bitcoin Cash`, `legacy`
- **Steps:** Load the bundled bitcoinjs networks from src/js/bip39-libs.js and src/js/bitcoinjs-extensions.js. Derive the public test seed at m/44'/145'/0'/0/0 once with libs.bitcoin.networks.bitcoin and once with libs.bitcoin.networks.litecoin, the network stored by the Litecoin onSelect and left in place by the Bitcoin Cash onSelect. Encode getAddress, toWIF, and the root toBase58 for both networks. Pass each legacy address to bchaddr.toCashAddress, bchaddr.toBitpayAddress, and bchaddrSlp.toSlpAddress. Build the Handshake address with KeyRing.fromPublic and the Tron address with base58check version 0x41. Derive the seed for the mnemonic abandon abandon ability at 2048 PBKDF2 rounds and repeat the address, WIF, root prefix, and conversion checks with libs.bitcoin.networks.dogecoin and libs.bitcoin.networks.bitcoin.
- **Observed Result:** The public test seed at m/44'/145'/0'/0/0 encodes under Bitcoin as address 1mW6fDEMjKrDHvLvoEsaeLxSCzZBf3Bfg, WIF prefix Kx, root prefix xprv, and cashaddr bitcoincash:qqyx49mu0kkn9ftfj6hje6g2wfer34yfnq5tahq3q6. Under the Litecoin network it encodes as address LKzTMsX4SPZuU6cW6wEArfQieRMqNfjdzH, WIF T4RWMnYpx6edMW3gf3B2Mmb4thGmFLx47VzcRvMZ1iwjKqieLeF1, and root prefix Ltpv. toCashAddress, toBitpayAddress, and toSlpAddress throw Received an invalid Bitcoin Cash address as input. Handshake address hs1qykxx73mpzz84n2l2dc943mf3vr0cur7p4yhr8m is the same under both networks, while the WIF changes. Tron address TAWBwqYrBuzyryZ4yLjXW94p2VQHzFRtNj and hex private key 28e9c4f61f735a059af93e0d9aca0b640126c827975841ad83723ccef295e659 are the same under both networks, while the root prefix changes from xprv to Ltpv. For the mnemonic abandon abandon ability, Bitcoin parameters produce legacy address 1JKvb6wKtsjNoCRxpZ4DGrbniML7z5U16A, WIF KxbCheZjSzF48zyka4QK1ToSYmz3REZiePU6FPc99qqFs8WuHyVY, and cashaddr bitcoincash:qzlquk7w4hkudxypl4fgv8x279r754dkvur7jpcsps. Dogecoin parameters produce legacy address DNU28MsyCHdfLCcZZ93mpcmPbV4RPkQ6C8, WIF QPz7rVNihbjBNXNoALF6tge41p1cTnhXXeA131zytCScK4VU5pZf, and root prefix dgpv, with address version 30 and WIF version 158. The same three conversions throw.

**Smallest Fix:**
Assign libs.bitcoin.networks.bitcoin in the Bitcoin Cash, Simple Ledger Protocol, Handshake, and Tron onSelect handlers before setHdCoin and address formatting. Keep the existing cashaddr, BitPay, SLP, Handshake, and Tron conversions on that network.

Target `src/js/index.js`:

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

**Acceptance Criteria:**
- [ ] `BCH`, `SLP`, `HNS`, and `TRX` `onSelect` handlers explicitly reset `network = libs.bitcoin.networks.bitcoin`.
- [ ] Switching from Litecoin or Dogecoin to BCH/SLP/HNS/TRX produces Bitcoin-version `xprv`/`xpub` and valid CashAddr/BitPay/SLP/HNS/TRX encodings.

---

### ISSUE-09: [MEDIUM] Release signature does not bind bip39-standalone.html

- **Labels:** `security`, `release`, `docs`
- **Priority:** `P1`
- **Suggested Milestone:** `v0.6.0-security`
- **Dependencies:** None
- **Audit Fingerprint:** `release_process.md:signature-omits-standalone-artifact`

**Description:**
The file a consumer opens is bip39-standalone.html. release_process.md runs python compile.py, compile.py writes that filename, and .gitignore excludes it, so the later git tag does not store those bytes. The procedure computes sha256sum of the file, clearsigns /tmp/signature.txt, and attaches the html and signature.txt.asc as separate release files. gpg --verify signature.txt.asc checks the clearsigned notes and has no html operand. A later releaser step downloads the GitHub copy and compares sha256 to an expected value; that comparison is not passed to gpg, the procedure does not require the digest inside the notes, and the hosted-copy step does not repeat it. readme.md tells the consumer to download the html from the releases and open it. Tests load src/index.html, so a passing suite does not identify the standalone bytes.

**PoC / Reproduction:**
- **Payloads:** `bip39-standalone-fixture-A`, `bip39-standalone-fixture-B`, `gpg --clearsign /tmp/signature.txt`, `gpg --verify signature.txt.asc`
- **Steps:** Write dummy release notes that do not mention bip39-standalone.html and do not contain a digest. Run gpg --clearsign on those notes and write signature.txt.asc. The signed input is only the notes file, the same operand role as /tmp/signature.txt on release_process.md line 12. Hash two different dummy artifact bodies, bip39-standalone-fixture-A and bip39-standalone-fixture-B. Run gpg --verify signature.txt.asc, matching release_process.md line 21, without passing either artifact body.
- **Observed Result:** gpg --verify signature.txt.asc exited 0 and reported a good signature from verifier-12-fixture. GnuPG printed: WARNING: not a detached signature; file 'signature.txt' was NOT verified! sha256 of bip39-standalone-fixture-A was 04ac3a8d69b29736319d3a13daa5a71ffd42af73928bf58c2a1d3411a7eedeb8 and sha256 of bip39-standalone-fixture-B was d54fc704e4fc0b281b2c48388dcfd4f6eb5ccfbff9d9bb4f5ba6afcba63b4803. Neither digest appeared in the clearsigned text, and neither artifact path was an argument to gpg.

**Smallest Fix:**
Detach-sign bip39-standalone.html, put that digest in the clearsigned notes, and make the consumer check gpg --verify bip39-standalone.html.asc bip39-standalone.html. Run the suite against the generated standalone file, or record the digest of the tested document beside the standalone digest. Before any hosted copy, verify the detached signature over the bytes to be published.

Target `release_process.md`:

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

**Acceptance Criteria:**
- [ ] `release_process.md` requires detached GPG signing (`gpg --detach-sign --armor --output bip39-standalone.html.asc bip39-standalone.html`), embedding the SHA-256 digest in signed notes, and testing the generated standalone artifact.
- [ ] Consumer verification instructions check `gpg --verify bip39-standalone.html.asc bip39-standalone.html` before opening or mirroring.

---

### ISSUE-10: [MEDIUM] Elastos rows label BIP44 keys with the active BIP32 path

- **Labels:** `security`, `coins`
- **Priority:** `P1`
- **Suggested Milestone:** `v0.6.0-security`
- **Dependencies:** ISSUE-02
- **Audit Fingerprint:** `src/js/index.js:calcAddressForELA.bip32-path-label`

**Description:**
Elastos address rows take their private key from libs.elastosjs.getDerivedPrivateKey(seed, coin, account, change, index). That call derives m/44'/coin'/account'/change/index, with purpose 44 hardcoded in the bundled library. indexText is assigned from getDerivationPath before the Elastos branch and is left unchanged when the branch replaces the address and keys. On the BIP44 tab the purpose and coin inputs are readonly, purpose stays 44, and selecting Elastos writes coin 2305, so the label matches the helper; account and change are read by both the label and the helper. On the BIP32 tab getDerivationPath returns the editable path field, whose initial value is m/0, so the row label is m/0/index while the address, private key, and the extended key written by displayBip32InfoForELA still come from the BIP44 helper. Stellar and ZooBC in the same function write indexText to the path they derive. calcForDerivationPath returns before building rows when a segwit tab is selected and networkHasSegwit() is false. The Elastos network entry has no p2wpkh or p2wpkhInP2sh parameters, so BIP49, BIP84, and BIP141 stop before this row.

**PoC / Reproduction:**
- **Payloads:** `BIP32 path m/0`, `Elastos derivation m/44'/2305'/0'/0/0`
- **Steps:** Select Elastos and the BIP32 tab with the default path m/0. Read the address-row path text, which is the BIP32 field plus the row index. Compare that label with the BIP44 arguments passed to calcAddressForELA.
- **Observed Result:** For the public BIP39 test seed of abandon x11 about with an empty passphrase, coin 2305, account 0, change 0, and index 0, the BIP32 row label is m/0/0. getDerivedPrivateKey(seed, 2305, 0, 0, 0) matches an explicit P-256 derivation of m/44'/2305'/0'/0/0 (private-key prefix 73779ab9fef6, address prefix EZSCocwg) and differs from a same-curve derivation of m/0/0 (private-key prefix 296966f124f7, address prefix Eb16kvNr). getBip32ExtendedPrivateKey for those BIP44 fields is the parent of that child, so the extended key and the address agree with each other and disagree with the path label. Coin type 0 yields the same helper key as 2305 because the library treats a zero coin as 2305; coin type 1 differs (prefix 31a0b7df8fea). Selecting Elastos writes 2305 into the readonly coin field, so the reachable mismatch is the BIP32 path label.

**Smallest Fix:**
When Elastos is selected outside the BIP44 tab, stop before replacing the extended key or the address row and tell the operator that Elastos derivation uses the BIP44 path. When it is selected on BIP44, set indexText to m/44'/coin'/account'/change/index after computing the address.

Target `src/js/index.js`:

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

Target `src/js/index.js`:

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

**Acceptance Criteria:**
- [ ] Selecting Elastos outside the BIP44 tab shows an explicit validation error instead of emitting mislabeled BIP32 paths.
- [ ] BIP44 Elastos rows label the path strictly as `m/44'/<coin>'/<account>'/<change>/<index>`.

---

### ISSUE-11: [MEDIUM] A rejected derivation path still supplies keys when more address rows are generated

- **Labels:** `security`
- **Priority:** `P1`
- **Suggested Milestone:** `v0.6.0-security`
- **Dependencies:** None
- **Audit Fingerprint:** `src/js/index.js:calcForDerivationPath:stale-bip32ExtendedKey`

**Description:**
calcForDerivationPath clears the address table and the displayed extended-key fields before path validation. When validation fails, or when calcBip32ExtendedKey throws, the function leaves the previous bip32ExtendedKey in place. showMore does not revalidate the path or the extended key. With a numeric start index it derives rows from that previous key, labels them with the current path, and the last row clears the feedback line.

**PoC / Reproduction:**
- **Payloads:** `000102030405060708090a0b0c0d0e0f`, `m/0`, `m/1/0wrong1/1`, `0`
- **Steps:** Load the BIP32 test-vector seed and derive the default path so an extended key exists. Set the more-rows start index to 0. On the BIP32 tab, replace the path with m/1/0wrong1/1 and observe the invalid-character error and an empty table. Click more rows.
- **Observed Result:** The extended key remained the m/0 key, while the extended-key fields stayed blank. Row start 0 derived address 12CL4K2eVqj7hQTix7dM7CVHCkpP17Pry3, the same address as m/0/0, and the row label was m/1/0wrong1/1/0. The next row was 13Q3u97PKtyERBpXg31MLoJbQsECgJiMMw, the m/0/1 address, labeled m/1/0wrong1/1/1. Both rows carried a private key. hidePending cleared the feedback text when the last new row finished. The same stale key remained when m/2147483648' threw Expected UInt31, got Number 2147483648, and more rows then labeled that m/0/0 address as m/2147483648'/0.

**Smallest Fix:**
Null the extended key before any return from calcForDerivationPath, keep it null when validation fails or derivation throws, and refuse showMore while the path is invalid or the extended key is absent.

Target `src/js/index.js`:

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

**Acceptance Criteria:**
- [ ] `calcForDerivationPath()` nulls `bip32ExtendedKey` before any validation/segwit return or `calcBip32ExtendedKey` exception.
- [ ] `showMore()` checks `!bip32ExtendedKey` and `findDerivationPathErrors(...)` before generating additional rows.

---

### ISSUE-12: [MEDIUM] Litecoin testnet prefix checkbox switches the network to mainnet

- **Labels:** `security`, `coins`
- **Priority:** `P1`
- **Suggested Milestone:** `v0.6.0-security`
- **Dependencies:** None
- **Audit Fingerprint:** `src/js/index.js:litecoinUseLtubChanged.testnet`

**Description:**
Litecoin and Litecoin testnet both reveal the Ltub prefix checkbox. The change handler always assigns the mainnet litecoin or litecoinXprv network, then re-derives from the seed. Litecoin testnet parameters are discarded on either checkbox state. The resulting address and extended key are mainnet values while the dropdown still says Litecoin testnet.

**PoC / Reproduction:**
- **Payloads:** `public BIP39 test seed 5eb00bbddcf069084889a8ab9155568165f5c453ccb85e70811aaed6f6da5fc19a5ac40b389cd370d086206dec8aa6c43daea6690f20ad3d8d48b2d2ce9e38e4`, `path m/44'/1'/0'/0/0`
- **Steps:** Derive the public test seed at m/44'/1'/0'/0/0 with litecointestnet, then with litecoin, then with litecoinXprv. Compare the first address, pubKeyHash, and root-key prefix.
- **Observed Result:** Testnet produces mkpZhYtJu2r87Js3pDiWJDmPte2NRZ8bJV with pubKeyHash 111 and root prefix tprv. Both checkbox assignments produce LQXZfi7AAfevb15bGnjRkKcqErnwc4SVq5 with pubKeyHash 48. The checked network uses BIP32 public version 27108450 and root prefix Ltpv. The cleared network uses BIP32 public version 76067358 and root prefix xprv. The child public key is identical on all three networks, and neither mainnet network remains testnet.

**Smallest Fix:**
If the selected coin is Litecoin testnet, assign litecointestnet and do not apply litecoin or litecoinXprv. Apply those mainnet objects only when the selected coin is Litecoin. Then call adjustNetworkForSegwit so a BIP49 or BIP84 tab keeps the segwit parameters and bech32 prefix of that base network. Re-derive with seedChanged. Do not call rootKeyChanged: it checks the displayed key's existing version bytes against the new network and rejects the key.

Target `src/js/index.js`:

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

**Acceptance Criteria:**
- [ ] `litecoinUseLtubChanged()` keeps `libs.bitcoin.networks.litecointestnet` active whenever `LTCt - Litecoin Testnet` is selected and only toggles `litecoin` / `litecoinXprv` on Litecoin mainnet.
- [ ] `adjustNetworkForSegwit()` is called before `seedChanged()` so BIP49/BIP84 prefixes remain consistent.

---

### ISSUE-13: [LOW] Entropy with no usable symbols leaves the previous mnemonic on screen

- **Labels:** `security`
- **Priority:** `P2`
- **Suggested Milestone:** `v0.6.0-security`
- **Dependencies:** None
- **Audit Fingerprint:** `bip39.entropy.filtered-empty-keeps-prior-mnemonic`

**Description:**
A trim-empty entropy value clears the mnemonic and shows Blank entropy. A non-blank value that filters to zero symbols, such as zzzz, takes a different path: the bit and word counts are reset to 0 and setMnemonicFromEntropy returns without changing the phrase. entropyChanged then only hides the pending indicator. The previous mnemonic and derived addresses stay beside entropy text that did not generate them, and no error is shown.

**PoC / Reproduction:**
- **Payloads:** `0123456789abcdef0123456789abcdef`, `zzzz`, `????`, `gggg`
- **Steps:** Enable Show entropy details and enter 0123456789abcdef0123456789abcdef. Wait until a mnemonic and addresses are shown. Replace the entropy with zzzz and wait for the input debounce. Compare the mnemonic, the address rows, and the entropy bit count with their values before the replacement.
- **Observed Result:** The hex value autodetected as hexadecimal, kept 128 bits, and Mnemonic.toMnemonic set the phrase to "abuse boss fly battle rubber wasp afraid hamster guide essence vibrant tattoo", after which phraseChanged ran. Entropy.fromString("zzzz") returned the card alphabet with zero events and an empty bit string. setMnemonicFromEntropy then returned without changing that phrase, after setting the bit and word counts to 0. entropyChanged called only hidePending: clearDisplay and phraseChanged did not run, so the phrase and the address list from the hex value stayed and no validation error was shown. ???? and gggg did the same. A whitespace-only value took the blank branch, cleared the phrase, and showed Blank entropy.

**Smallest Fix:**
In the unchanged-phrase branch, treat zero extracted symbols like blank entropy: clear the mnemonic, split cards, and derived keys, then show an error. Show the error after clearDisplay so clearDisplay does not hide it.

Target `src/js/index.js`:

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

**Acceptance Criteria:**
- [ ] Entering non-blank entropy containing zero symbols in the active alphabet clears mnemonic, split cards, seed, and derived keys and displays a validation error.
- [ ] No stale mnemonic or keys from the previous input remain visible.

---

### ISSUE-14: [LOW] Opening entropy details can reinterpret generator hex and replace the mnemonic

- **Labels:** `security`
- **Priority:** `P2`
- **Suggested Milestone:** `v0.6.0-security`
- **Dependencies:** None
- **Audit Fingerprint:** `bip39.entropy.generator-hex-autodetect-reparse`

**Description:**
Generate stores the CSPRNG bytes as hexadecimal and leaves alphabet autodetect enabled. Showing entropy details reads that hex back through Entropy.fromString. A string whose hexadecimal digits are only 0-9 is classified as a lower base. When it is not entirely binary, dice, or base 6, getBase returns base 10, and the raw-entropy truncation then builds a different, shorter mnemonic or clears it. For 17354137 the replacement is empty. For 17354137449721678802176252727057 a 12-word mnemonic becomes 6 words. The phrase-entry path already avoids this by locking the type to hexadecimal.

**PoC / Reproduction:**
- **Payloads:** `17354137`, `17354137449721678802176252727057`
- **Steps:** Load the page and confirm the hexadecimal entropy radio is the one marked in the HTML. Generate is not required for the re-parse itself. Enable Show entropy details and enter 17354137, which is the hex of bytes 0x17 0x35 0x41 0x37. Observe the detected type base 10, 24 total bits, and an empty mnemonic. Explicit hexadecimal of the same string is the 3-word mnemonic blame present evidence. Replace the entropy with 17354137449721678802176252727057. Observe base 10, 90 bits, and the 6-word mnemonic exercise describe angry torch road blood. Explicit hexadecimal is the 12-word mnemonic blame present evidence matrix improve record cactus drill girl near orchard puppy.
- **Observed Result:** 17354137 autodetects as base 10, 24 bits truncated to 0, and yields no mnemonic, while toMnemonic of those bytes and explicit hexadecimal both yield blame present evidence. 17354137449721678802176252727057 autodetects as base 10, 90 bits truncated to 64, and yields exercise describe angry torch road blood, while explicit hexadecimal yields blame present evidence matrix improve record cactus drill girl near orchard puppy.

**Smallest Fix:**
When the generator writes hexadecimal entropy, pin the alphabet the same way the mnemonic-to-entropy path already does. Manual ambiguous input can keep autodetect.

Target `src/js/index.js`:

```javascript
var entropyHex = uint8ArrayToHex(data);
DOM.entropy.val(entropyHex);
DOM.entropyMnemonicLength.val("raw");
DOM.entropyTypeInputs.prop("checked", false);
DOM.entropyTypeInputs.filter("[value='hexadecimal']").prop("checked", true);
entropyTypeAutoDetect = false;
return words;
```

**Acceptance Criteria:**
- [ ] `generateRandomPhrase()` explicitly checks the `hexadecimal` radio button and sets `entropyTypeAutoDetect = false` after writing random hex entropy.
- [ ] Toggling `Show entropy details` on an all-decimal generated hex string preserves the exact generated mnemonic.

---

### ISSUE-15: [LOW] A zero split-card seed prints the full mnemonic on every card

- **Labels:** `security`
- **Priority:** `P2`
- **Suggested Milestone:** `v0.6.0-security`
- **Dependencies:** None
- **Audit Fingerprint:** `bip39.entropy.split-card-lcg-zero-seed`

**Description:**
The 2-of-3 card shuffle seeds a Park-Miller generator from the first signed SHA-256 word. Three word values map to seed 0. The generator then stays at 0, every selection index is -1, and words are removed from the pool without being recorded as hidden. Each card therefore keeps every word. Checksum validation runs before the split and does not inspect this seed. The crack-time line still describes a brute-force attack on a one-third share.

**PoC / Reproduction:**
- **Payloads:** `sha256-word:0`, `sha256-word:2147483647`, `sha256-word:-2147483647`
- **Steps:** Use the 12-word fixture abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about. Compute the seed exactly as writeSplitPhrase does: Math.abs(firstSjclSha256Word) % 2147483647. Run the same selection loop with the first hash word forced to 0, 2147483647, and -2147483647. Compare each card with the original word list, count XXXX tokens, and compute the one-card hack-time string from the word count.
- **Observed Result:** All three hash words produce seed 0. On the abandon fixture every selected index is -1, each card missing count is 0, and each card text is the full phrase. The warning is still Time to hack with only one card: 109 seconds. That fixture's real sjcl word hides 4 words per card and reconstructs from every pair. The same loop on 2000 other 12-word phrases, hashed with this repository's sjcl, hid 4 words per card and reconstructed from every pair, with no seed of 0.

**Smallest Fix:**
Keep the Park-Miller state inside 1..2147483646, and if a selection index is outside the remaining list, stop and show an error instead of emitting unredacted cards.

Target `src/js/index.js`:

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

**Acceptance Criteria:**
- [ ] Split-card Park-Miller PRNG clamps `seed` to `1..2147483646` (mapping `0` to `1`) and fails closed with an error if any shuffle index falls out of range.
- [ ] Unit test covers the 3 SHA-256 zero-modulus words (`0`, `2147483647`, `-2147483647`) and confirms non-zero missing word counts on all 3 cards.

---

### ISSUE-16: [LOW] RSK, Tron, and Cosmos-family private keys drop leading zero bytes

- **Labels:** `security`, `coins`
- **Priority:** `P2`
- **Suggested Milestone:** `v0.6.0-security`
- **Dependencies:** None
- **Audit Fingerprint:** `coin-encoder/unpadded-private-scalar`

**Description:**
In TableRow.calculateValues the Ethereum encoder serializes the secp256k1 scalar with keyPair.d.toBuffer(32), and the suite requires that leading zero to stay in the displayed key. RSK instead calls toBuffer() with no width and passes the result to ethUtil.bufferToHex. Tron, THORChain, and Terra hex-encode that short buffer. Cosmos and Starname base64-encode it. The same function already passes 32 for Nebulas, EOS, FIO, and Whitecoin. Phrase checks and derivation-path checks do not restore a dropped leading byte, and the private-key cell is filled with the formatted string as-is. Comparable BIP39 tooling and this file's Ethereum path keep the canonical 32-byte scalar; these six encoders do not. For the public test seed, m/44'/137'/0'/0/46 is a scalar whose first byte is zero, and that path is the one RSK selects (coin 137). The displayed form is 31 bytes. The bundled ethUtil.isValidPrivate rejects it and privateToAddress throws because the length is not 32, while the 32-byte scalar is valid and is the scalar whose public key the row address is computed from. Tron (coin 195), Cosmos Hub (118), THORChain (931), Terra (330), and Starname (234) use the same unpadded call on their own BIP44 paths, so the omission applies there when that coin's scalar starts with zero. Reading the short buffer as a big-endian integer recovers the scalar; copying those displayed bytes into a fixed 32-byte buffer from the left does not.

**PoC / Reproduction:**
- **Payloads:** `20da140d3dd1df8713cefcc4d54ce0e445b4151027a1ab567b832f6da5fcc5afc1c3a3f199ab78b8e0ab4652efd7f414ac2c9a3b81bceb879a70f377aa0a58f3`, `m/44'/137'/0'/0/46`
- **Steps:** Load the public test seed with HDNode.fromSeedHex. The Bitcoin network object and the RSK network object produce the same scalar. Derive m/44'/137'/0'/0/46. Compare keyPair.d.toBuffer() with keyPair.d.toBuffer(32). Format the short buffer with bufferToHex, hex, and base64, which is what RSK, Tron, THORChain, Terra, Cosmos, and Starname write. Call ethUtil.isValidPrivate and ethUtil.privateToAddress on the short buffer and on the 32-byte buffer.
- **Observed Result:** toBuffer() is 31 bytes and toBuffer(32) is 32. The RSK string is 0x7f4d11505adbf6bac1583db2da9a9b4957a579a839641e07a5058d650b6b2f. The scalar that matches the address is 0x007f4d11505adbf6bac1583db2da9a9b4957a579a839641e07a5058d650b6b2f. Tron, THORChain, and Terra hex is the 31-byte form without 0x. The displayed base64 f00RUFrb9rrBWD2y2pqbSVeleag5ZB4HpQWNZQtrLw== decodes to those 31 bytes; the 32-byte base64 is AH9NEVBa2/a6wVg9stqam0lXpXmoOWQeB6UFjWULay8=. ethUtil.isValidPrivate is false for the short buffer and true for the 32-byte buffer. privateToAddress throws 'private key length is invalid' on the short buffer and returns 3663c9d0811d74ec1cb5a27c33a5b580a9dc6a99 for the 32-byte buffer, the same address as the key's public key. bigi.fromBuffer of the short buffer equals the original scalar.

**Smallest Fix:**
Serialize every secp256k1 private key with an explicit 32-byte width before hex or base64 encoding, matching the Ethereum, Nebulas, EOS, FIO, and Whitecoin calls already in this function.

Target `src/js/index.js`:

```javascript
privkey = libs.ethUtil.bufferToHex(keyPair.d.toBuffer(32)); // RSK
privkey = keyPair.d.toBuffer(32).toString('hex'); // TRX, RUNE, LUNA
privkey = keyPair.d.toBuffer(32).toString('base64'); // ATOM, IOV
```

**Acceptance Criteria:**
- [ ] RSK, TRX, ATOM, RUNE, LUNA, and IOV private key encoders call `keyPair.d.toBuffer(32)` so leading `0x00` bytes are never stripped.
- [ ] Regression test using a 31-byte scalar derivation index confirms 64 hex chars (or 44-char base64 for Cosmos/Starname) and valid import into `ethUtil.isValidPrivate`.

---

### ISSUE-17: [LOW] Derivation path checks accept empty segments and index 2^31

- **Labels:** `security`
- **Priority:** `P2`
- **Suggested Milestone:** `v0.6.0-security`
- **Dependencies:** None
- **Audit Fingerprint:** `src/js/index.js:findDerivationPathErrors.isnan-depth-and-2e31`

**Description:**
findDerivationPathErrors is a partial path check. The character filter replaces /^[0-9]+'?$/ and rejects the segment only when the remainder is non-empty, so an empty segment is kept. The following guard calls isNaN on the loop counter depth, so a segment whose parseInt result is NaN is kept. calcBip32ExtendedKey then continues past every NaN segment. A BIP32 or BIP141 path with a double slash or a trailing slash is labeled with that slash and derived as the path with the empty segment removed. The upper bound compares the index with greater-than against Math.pow(2, 31), so 2147483648 passes. HDNode.derive treats that index as the hardened bit and returns the same key as m/0'. The form 2147483648' also passes and then deriveHardened throws Expected UInt31. Vendored HDNode.derivePath rejects the empty-segment strings, which is the comparable BIP32 parser behavior.

**PoC / Reproduction:**
- **Payloads:** `m/44'//0`, `m/44'/0`, `m/2147483648`, `m/0'`, `m/2147483648'`, `5eb00bbddcf069084889a8ab9155568165f5c453ccb85e70811aaed6f6da5fc19a5ac40b389cd370d086206dec8aa6c43daea6690f20ad3d8d48b2d2ce9e38e4`, `000102030405060708090a0b0c0d0e0f`, `m/0//1`, `m/0'/1/`
- **Steps:** Load the extracted findDerivationPathErrors and calcBip32ExtendedKey with a root key from the public BIP39 test seed 5eb00bbddcf069084889a8ab9155568165f5c453ccb85e70811aaed6f6da5fc19a5ac40b389cd370d086206dec8aa6c43daea6690f20ad3d8d48b2d2ce9e38e4. Run the page checks and the page derivation loop on m/44'//0 and m/2147483648, and compare the extended key and the first address row with m/44'/0 and m/0'. Repeat m/0//1 and m/0'/1/ with BIP32 test vector 1 seed 000102030405060708090a0b0c0d0e0f, and compare each raw string with HDNode.derivePath.
- **Observed Result:** m/44'//0, m/2147483648, and m/2147483648' returned no validation error. On the public test seed, m/44'//0 and m/44'/0 produced the same extended key and the same node address 1JWXtpmSCTEJgNAmx9mAiZmEpxT5yKHxjK; the first address row was 19WrNkbFMPZWwzX2BcAX2rfjX3XvbM7V4v, labeled m/44'//0/0. m/2147483648 and m/0' produced the same extended key and the same node address 15E71CDmjirqPGsS9bzuvKXHPCwnwwn93T; the first address row was 1Q5FHbm75ZYDnHkGgBC2y8cCn8cTrqK37v, labeled m/2147483648/0. m/2147483648' then threw Expected UInt31, got Number 2147483648. On BIP32 test vector 1, m/0//1 matched m/0/1 and m/0'/1/ matched m/0'/1, while HDNode.derivePath rejected both raw strings.

**Smallest Fix:**
In findDerivationPathErrors, reject a segment whose parsed index is NaN and reject an index greater than or equal to 2^31. calcForDerivationPath already returns before calcBip32ExtendedKey when that check returns an error, so these paths are not derived.

Target `src/js/index.js`:

```javascript
var indexValue = parseInt(index.replace("'", ""), 10);
if (isNaN(indexValue)) {
    return "Invalid number at depth " + depth;
}
if (indexValue < 0 || indexValue >= maxIndexValue) {
    return "Value of " + indexValue + " at depth " + depth + " must be less than " + maxIndexValue;
}
```

**Acceptance Criteria:**
- [ ] `findDerivationPathErrors` rejects empty segments (`m/44'//0`, `m/0'/1/`), non-numeric segments, and any index `< 0` or `>= 2147483648` (`2^31`).
- [ ] Unit tests verify `m/44'//0`, `m/0'/1/`, `m/2147483648`, and `m/2147483648'` all return validation errors without deriving keys.

## Milestone 2–4: Modernization, Coins, Quality, and Release Engineering

---

### ISSUE-18: Client-side hardening: strict offline CSP, noopener links, full secret clearing, and BIP38/xpub edge fixes

- **Labels:** `security`, `ux`
- **Priority:** `P1`
- **Suggested Milestone:** `v0.6.0-security`
- **Dependencies:** ISSUE-01, ISSUE-11

**Description:**
Address non-vulnerability hardening findings surfaced during the audit:

1. Add a strict offline `<meta http-equiv="Content-Security-Policy">` blocking remote network connections, object embeds, framing, and external script loads.

2. Add `rel="noopener noreferrer"` on all 38 `target="_blank"` anchors and upgrade cleartext `http://bip32.org/` and `http://getbootstrap.com/` links (or remove dead external sites).

3. Extend `.visual-privacy` CSS to mask `.csv` and `.qr-container`, and add `autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"` to `#phraseSplit` and `#bip85Field`.

4. Expand `clearDerivedKeys()` to clear `#seed`, `#bip49accountXprv/Xpub`, `#bip84accountXprv/Xpub`, and `#bip85Field` whenever validation fails or inputs clear.

5. Remove `console.log` of mistyped mnemonic words (`src/js/index.js:857`), fix root-key edit cancellation writing `[object Object]` (`src/js/index.js:432`), pad BIP38 scalar input (`keyPair.d.toBuffer(32)` at `src/js/index.js:1270`), verify `typeof crypto.getRandomValues === 'function'` in `hasStrongRandom()`, and reject `Use hardened addresses` with `xpub` across all tabs (not just BIP32).

**Acceptance Criteria:**
- [ ] CSP meta tag blocks external `connect-src`, `script-src`, `img-src`, and `frame-src` verified via Playwright console check.
- [ ] Zero `target="_blank"` links lack `rel="noopener noreferrer"`; zero `http://` links remain.
- [ ] Enabling `Hide all private info` hides CSV textarea and disables QR display; clearing/invalidating mnemonic clears BIP49/84/85/seed fields.
- [ ] Cancelling `#root-key` edit prompt restores base58 string, and BIP38 encryption works for keys with leading `0x00` bytes.

---

### ISSUE-19: Slim supported coin list from 205 entries to 11 active chains and drop dead per-coin libraries

- **Labels:** `coins`, `deps`, `perf`
- **Priority:** `P1`
- **Suggested Milestone:** `v0.7.0-modernize`
- **Dependencies:** ISSUE-02, ISSUE-03, ISSUE-07, ISSUE-08, ISSUE-10, ISSUE-12, ISSUE-16

**Description:**
Prune `networks[]` (`src/js/index.js`) from 205 entries down to 11 core active chains (`BTC`, `BTC Testnet`, `BTC RegTest`, `ETH (EVM Networks)`, `LTC`, `DOGE`, `BCH`, `XRP`, `XLM`, `ATOM`, `TRX`), removing 194 dead/duplicate/obscure forks, redundant EVM clones, and altcoin testnets per `audit/REPORT.md` Section 3.

Delete now-unused per-coin npm dependencies (`elastos-wallet-js`, `nebulas`, `handshake-util`, `groestlcoinjs-lib`, `bip38grs`, `bchaddrjs-slp`, `nanocurrency-web`), dead exports (`base32`, `jsrsasign`), unused `src/js/*-util.js` helpers (`eos`, `fio`, `xwc`, `jingtum`, `casinocoin`), and 165+ unused entries in `src/js/bitcoinjs-extensions.js` / `segwit-parameters.js`. Removing `elastos-wallet-js` and `nebulas` also eliminates transitive `jsrsasign@8.0.24` (CVSS 9.3), `axios@0.18.1`, `follow-redirects@1.5.10`, and `lodash@4.17.20`.

**Acceptance Criteria:**
- [ ] Coin selector displays only the 11 vetted defaults (plus `Custom (SLIP-44 Coin Type)` from `ISSUE-21`).
- [ ] All removed per-coin npm dependencies and dead `src/js/*-util.js` files are deleted from repository and bundle.
- [ ] Existing official test vectors pass for all 11 retained chains.

---

### ISSUE-20: Migrate cryptography stack from legacy Browserify libs and SJCL to audited @scure/* and @noble/* ESM packages

- **Labels:** `deps`, `security`
- **Priority:** `P1`
- **Suggested Milestone:** `v0.7.0-modernize`
- **Dependencies:** ISSUE-19

**Description:**
Replace `libs/combined/package.json` legacy/git-pinned cryptography (`bitcoinjs-lib@3.3.2`, `ethereumjs-util@6.0.0`, `sjcl-bip39.js`, `jsbip39.js`, `elliptic@6.5.4`, `create-hash`, `bs58`, `base-x`, `bech32`, `stellar-base@0.10.0`, `ed25519-hd-key@1.2.0`, `buffer`, `unorm`, `javascript-biginteger`, `bchaddrjs@0.4.4`, `bip38@2.0.2`, `bip85@0.0.3`) with the aligned audited v2.4.x `@noble` / `@scure` ecosystem:

- `@scure/bip39@2.4.0` (with all 10 official wordlists & NFKD handling)

- `@scure/bip32@2.4.0` + `@scure/btc-signer@2.4.1`

- `@scure/base@2.4.0` (Bech32, Bech32m, Base58, Base58Check, Base58XRP)

- `@noble/hashes@2.4.0` + `@noble/curves@2.4.0` (secp256k1, schnorr, ed25519 SLIP-0010, keccak256, sha256/512, ripemd160, pbkdf2)

- `bech32cashaddr@1.0.0` (or minimal CashAddr encoder over `@scure/base`), `bip38@3.1.2` (or `@noble/hashes/scrypt`), and BIP85 over `@scure/bip32` + `@noble/hashes`.

Also delete legacy pre-v0.4.0 `libs/` directories (`libs/base-x`, `libs/bitcoinjs-bip38`, `libs/bitcoinjs-lib`, `libs/ethereumjs-util`, `libs/nanocurrency-web`, `libs/stellar-util`).

**Acceptance Criteria:**
- [ ] Zero `git://` or `git+ssh://` dependency specs remain in `package.json` or `package-lock.json`.
- [ ] `npm audit --audit-level=moderate` reports 0 vulnerabilities in production dependencies.
- [ ] All BIP32, BIP39 (10 languages), BIP44, BIP49, BIP84, BIP38, BIP85, SLIP-0010 Stellar, ETH, LTC, DOGE, BCH, XRP, ATOM, and TRX vectors produce byte-for-byte identical outputs to official vectors.

---

### ISSUE-21: Add Custom SLIP-44 Coin ID input with strict validation, key-only output, and SLIP-44 registry link

- **Labels:** `feature`, `coins`, `ux`
- **Priority:** `P1`
- **Suggested Milestone:** `v0.7.0-modernize`
- **Dependencies:** ISSUE-19, ISSUE-20

**Description:**
Add a `Custom (SLIP-44 Coin Type)` option to the Coin dropdown that reveals a numeric Coin ID input (`#custom-coin-id`), sets `m/44'/<coin>'/...`, and displays a direct link (`target="_blank" rel="noopener noreferrer"`) to the official SLIP-44 registry: https://github.com/satoshilabs/slips/blob/master/slip-0044.md.

- Validate `#custom-coin-id` strictly as a canonical unsigned decimal integer `0..2147483647` (`/^(0|[1-9][0-9]*)$/`), rejecting hex, floats, negatives, and `>= 2^31`.

- Suppress address encoding (`N/A`), WIF, and BIP49/BIP84/BIP86/BIP141 SegWit tabs when Custom Coin ID is active; output BIP32 Account/Derivation `xprv`/`xpub`, compressed/uncompressed hex public key, and 32-byte hex private key.

- Display an inline explanatory banner noting that SLIP-44 defines only the BIP44 coin index and not elliptic curve, hash function, or address prefix, so keys only are shown.

**Acceptance Criteria:**
- [ ] Selecting `Custom (SLIP-44 Coin Type)` exposes `#custom-coin-id` and clickable SLIP-44 link.
- [ ] Valid integers `0..2147483647` update `m/44'/<coin>'/<account>'/<change>/<index>` and derive matching secp256k1 `xprv`/`xpub` and hex pub/priv keys.
- [ ] Invalid coin IDs clear derived outputs and show an inline error; Address column displays `N/A` and never fabricates Bitcoin `1...` or `bc1...` addresses.
- [ ] UI banner clearly explains why address encodings are omitted.

---

### ISSUE-22: Add Bitcoin Taproot (BIP86 / P2TR Bech32m) derivation tab for Bitcoin Mainnet, Testnet, and RegTest

- **Labels:** `feature`, `coins`
- **Priority:** `P1`
- **Suggested Milestone:** `v0.7.0-modernize`
- **Dependencies:** ISSUE-20

**Description:**
Add a `BIP86` tab (`m/86'/<coin>'/<account>'/<change>/<index>`) using `@scure/btc-signer` (`p2tr`) and `@scure/base` (`bech32m`) for Bitcoin Mainnet (`bc1p...`), Testnet (`tb1p...`), and RegTest (`bcrt1p...`), including BIP86 account `xprv`/`xpub` display and SegWit/Taproot availability gating (`false` on non-BTC coins).

**Acceptance Criteria:**
- [ ] BIP86 tab derives official BIP86 test vectors (`m/86'/0'/0'/0/0` -> `bc1p5cyxnuxmeuwuvkwfem96lqzszd02n6xdcjrs20cac6yqjjwudpxqkedrcr` for the standard 12-word `abandon ... about` mnemonic).
- [ ] BIP86 tab displays unavailable message for non-Taproot coins (ETH, XRP, BCH, DOGE, Custom SLIP-44, etc.).

---

### ISSUE-23: Remove jQuery 3.2.1, Bootstrap 3.4.1, bootstrap.css.map, and zxcvbn 4.4.2; move to native DOM + minimal CSS + bit-entropy meter

- **Labels:** `deps`, `perf`, `ux`
- **Priority:** `P1`
- **Suggested Milestone:** `v0.7.0-modernize`
- **Dependencies:** ISSUE-20

**Description:**
Eliminate ~1.69 MB of legacy UI and dictionary weight:

- Remove `src/js/jquery-3.2.1.js` (268 KB, CVE-2020-11022/11023), `src/js/bootstrap.js` + `src/css/bootstrap.css` (221 KB, EOL v3), and `src/css/bootstrap.css.map` (391 KB).

- Replace jQuery selectors/events with native DOM (`querySelector`, `addEventListener`, `textContent`) and replace Bootstrap grid/tabs with ~10 KB self-contained responsive CSS.

- Remove `zxcvbn@4.4.2` (~800 KB dictionary in `bip39-libs.js`, which measures English password guesses rather than random entropy) and replace the crack-time/strength indicator with exact combinatorial entropy bits (`eventCount * log2(base)`), upgraded `kjua@0.10.0` (or tiny SVG QR), and `fast-levenshtein@3.0.0`.

**Acceptance Criteria:**
- [ ] Zero jQuery, Bootstrap, or `zxcvbn` code remains in source or built standalone HTML.
- [ ] Total entropy bits and crack-time display accurately reflect combinatorial entropy rather than English password dictionary matching.
- [ ] Responsive layout works cleanly on desktop and mobile viewports offline.

---

### ISSUE-24: Replace compile.py + Browserify/UglifyJS with reproducible Vite + vite-plugin-singlefile build

- **Labels:** `deps`, `perf`, `release`
- **Priority:** `P1`
- **Suggested Milestone:** `v0.7.0-modernize`
- **Dependencies:** ISSUE-19, ISSUE-20, ISSUE-23

**Description:**
Replace the multi-step `browserify | uglifyjs` + `python compile.py` pipeline with a unified `vite@8.x` + `vite-plugin-singlefile@2.3.4` + `esbuild` configuration.

- Configure deterministic bundling producing a single self-contained `dist/bip39-standalone.html` with zero external URLs and a strict inline CSP `<meta>` tag.

- Emit `dist/SHA256SUMS` automatically via `npm run build`.

- Target standalone HTML output <= 350 KB uncompressed (down from 4,556,233 bytes, >92% reduction).

**Acceptance Criteria:**
- [ ] `npm ci && npm run build` emits a single `dist/bip39-standalone.html` that runs offline under `file://` with zero network requests.
- [ ] Running `npm run build` twice produces bit-for-bit identical SHA-256 checksums.
- [ ] Compiled `dist/bip39-standalone.html` size is reduced by >90% compared to v0.5.6 (4.56 MB).

---

### ISSUE-25: Migrate legacy Selenium/Jasmine tests to Vitest with full official vectors and security regression coverage

- **Labels:** `tests`, `security`
- **Priority:** `P1`
- **Suggested Milestone:** `v0.8.0-quality`
- **Dependencies:** ISSUE-20, ISSUE-21, ISSUE-22, ISSUE-24

**Description:**
Replace `tests/spec/tests.js` (`jasmine@3.9.0` + `selenium-webdriver@3.6.0`, broken `jasmine.json` spec glob) with a fast `vitest` test suite covering:

- All official BIP39 vectors across all 10 languages (including NFC/NFKD Korean normalization).

- BIP32, BIP44, BIP49, BIP84, BIP86 (Taproot), BIP141, BIP38 (including 31-byte scalars), BIP85, and SLIP-0010 Stellar vectors.

- Regression tests for every confirmed audit finding (`ISSUE-01`..`ISSUE-17`) and custom SLIP-44 coin ID edge cases.

**Acceptance Criteria:**
- [ ] `npm test` runs in Node offline in <5 seconds with zero browser driver setup required.
- [ ] Every one of the 17 confirmed audit findings has a dedicated passing regression test.

---

### ISSUE-26: Add Playwright browser E2E suite against built bip39-standalone.html with zero-network assertions

- **Labels:** `tests`, `ci`
- **Priority:** `P1`
- **Suggested Milestone:** `v0.8.0-quality`
- **Dependencies:** ISSUE-24, ISSUE-25

**Description:**
Add `@vitest/browser-playwright` / Playwright end-to-end tests opening the compiled `dist/bip39-standalone.html` directly via `file://` (no HTTP server required in Chromium) while intercepting all requests to assert **zero external network calls**.

Verify key UI workflows: random generation, manual entropy (dice/cards/hex/base6/base10), custom PBKDF2 rounds, language switching, BIP44/49/84/86/32/141 tabs, Custom SLIP-44 coin ID, Visual Privacy toggle, CSV export, and QR dialog.

**Acceptance Criteria:**
- [ ] Playwright E2E tests execute against the compiled `dist/bip39-standalone.html` via `file://` and pass cleanly.
- [ ] Test fails immediately if any page load or interaction attempts an external HTTP/HTTPS/WebSocket request.

---

### ISSUE-27: Add GitHub Actions CI workflow for tests, lint, npm audit, and deterministic build verification

- **Labels:** `ci`, `tests`, `security`
- **Priority:** `P1`
- **Suggested Milestone:** `v0.8.0-quality`
- **Dependencies:** ISSUE-25, ISSUE-26

**Description:**
Create `.github/workflows/ci.yml` running on every push and pull request:

- Install with `npm ci` (pinned Node LTS).

- Run linter / typecheck, Vitest vector & regression suite, and Playwright E2E against built `dist/bip39-standalone.html`.

- Run `npm audit --audit-level=high`.

- Verify deterministic build reproducibility by building twice in clean steps and asserting equal `sha256sum`.

**Acceptance Criteria:**
- [ ] CI workflow runs cleanly on PRs and pushes to `master` with pinned action SHAs.
- [ ] Double-build SHA-256 check fails CI on non-deterministic outputs.

---

### ISSUE-28: Remediate WCAG 2.1 AA accessibility gaps across form controls, QR triggers, table semantics, and status alerts

- **Labels:** `ux`
- **Priority:** `P2`
- **Suggested Milestone:** `v0.8.0-quality`
- **Dependencies:** ISSUE-23

**Description:**
Fix accessibility issues identified in `src/index.html` and `src/css/app.css`:

- Associate every interactive control (currently 29 inputs lack `id`/`for` and 0 controls have `aria-*`) with explicit `<label for>` or `aria-label` (fix broken `for="phrase"` on `splitMnemonic` label).

- Replace hover-only `data-show-qr` `<span>` triggers with accessible `<button>` elements, `aria-expanded`, QR `<canvas>`/`<img>` `alt`/`aria-label`, and `Escape` dismissal.

- Add `<caption>`, `<th scope="col">`, and `aria-pressed` states on column toggles in the derived-address table.

- Replace `.feedback` orange `#444` banner with WCAG AA contrast status alerts using `role="status"` / `role="alert"` and `aria-live="polite"`.

**Acceptance Criteria:**
- [ ] Automated axe-core / Playwright accessibility scan reports 0 critical or serious WCAG 2.1 AA violations.
- [ ] All workflows (including QR inspection and tab switching) are 100% keyboard operable.

---

### ISSUE-29: UX polish: remove obsolete presets, add Clear All Secrets button, explicit Copy buttons, and WebCrypto PBKDF2 acceleration

- **Labels:** `ux`, `perf`, `feature`
- **Priority:** `P2`
- **Suggested Milestone:** `v0.8.0-quality`
- **Dependencies:** ISSUE-23, ISSUE-24

**Description:**
Modernize daily usability and runtime responsiveness:

- Remove obsolete wallet presets (`MultiBit HD`, legacy `blockchain.info`) from BIP32 client selector.

- Add a dedicated **Clear All Secrets** button clearing DOM fields and zeroing/nulling in-memory seed and key buffers.

- Add explicit user-clicked Copy buttons on key fields/rows with clear confirmation feedback (never reading/writing clipboard automatically).

- Use WebCrypto `crypto.subtle.deriveBits` (`PBKDF2` + `SHA-512`) where available, falling back seamlessly to `@noble/hashes/pbkdf2` when `crypto.subtle` is absent on restricted `file://` contexts.

**Acceptance Criteria:**
- [ ] Clicking `Clear All Secrets` clears mnemonic, passphrase, entropy, seed, root/account extended keys, BIP85, CSV, and table rows.
- [ ] WebCrypto acceleration matches `@noble/hashes` PBKDF2 output on 2048 and custom iteration counts.

---

### ISSUE-30: Optional post-slim chain: add Solana (SOL, SLIP-44 501) derivation via SLIP-0010 Ed25519

- **Labels:** `feature`, `coins`
- **Priority:** `P3`
- **Suggested Milestone:** `v0.8.0-quality`
- **Dependencies:** ISSUE-20, ISSUE-21

**Description:**
After migrating to `@noble/curves` and `@scure/base`, optionally add Solana (`SOL - Solana`, SLIP-44 `501`) using SLIP-0010 Ed25519 derivation (`m/44'/501'/<account>'/0'`) and Base58 address/keypair formatting with zero additional third-party dependencies.

**Acceptance Criteria:**
- [ ] Solana derivation matches standard Phantom/Solflare SLIP-0010 vectors (`m/44'/501'/0'/0'`).
- [ ] SegWit/Taproot tabs remain disabled for Solana.

---

### ISSUE-31: Automate signed reproducible release workflow publishing standalone HTML, SHA256SUMS, detached GPG signature, and provenance

- **Labels:** `release`, `ci`, `security`
- **Priority:** `P1`
- **Suggested Milestone:** `v1.0.0-release`
- **Dependencies:** ISSUE-09, ISSUE-24, ISSUE-27

**Description:**
Create `.github/workflows/release.yml` triggered on semver tags (`v*`) to build and test `dist/bip39-standalone.html`, generate `SHA256SUMS` and GitHub Artifact Attestations (`actions/attest-build-provenance`), and streamline maintainer detached GPG signing (`bip39-standalone.html.asc` and `SHA256SUMS.asc`) so every release asset is cryptographically bound to its checksum and signature.

**Acceptance Criteria:**
- [ ] Tagging a release produces GitHub Release assets containing `bip39-standalone.html`, `SHA256SUMS`, `SHA256SUMS.asc` / `.asc`, and build provenance.
- [ ] `gpg --verify bip39-standalone.html.asc bip39-standalone.html` and `sha256sum -c SHA256SUMS` succeed cleanly on downloaded assets.

---

### ISSUE-32: Update readme.md, release_process.md, and in-app help for the maintained fork and offline verification

- **Labels:** `docs`
- **Priority:** `P2`
- **Suggested Milestone:** `v1.0.0-release`
- **Dependencies:** ISSUE-21, ISSUE-22, ISSUE-31

**Description:**
Update `readme.md`, `release_process.md`, and in-app `More info` / `Offline Usage` sections to reflect Mikey's fork (`mikeyb/bip39`), new `npm run build` / `npm test` workflows, step-by-step `sha256sum` + `gpg --verify` instructions for consumers, slimmed coin list + Custom SLIP-44 usage + BIP86 Taproot documentation, and removal of stale `http://bip32.org/` / `@bip39tool` references.

**Acceptance Criteria:**
- [ ] README and in-app links contain zero dead/cleartext `http://` URLs or stale `python compile.py` / `iancoleman.io` references.
- [ ] Consumer verification instructions accurately verify detached GPG signatures and SHA-256 digests.

---

### ISSUE-33: Audit and update LICENSE and THIRD-PARTY-LICENSES.txt attributions

- **Labels:** `docs`, `release`
- **Priority:** `P2`
- **Suggested Milestone:** `v1.0.0-release`
- **Dependencies:** ISSUE-20, ISSUE-23

**Description:**
Update `LICENSE` and generate `THIRD-PARTY-LICENSES.txt` for releases:

- Preserve `Copyright (c) 2014-2016 Ian Coleman` in `LICENSE` alongside `Copyright (c) 2026 Mikey (mikeyb)` under MIT.

- Remove SJCL's dual BSD/GPL-2.0 attribution once `src/js/sjcl-bip39.js` is replaced with MIT `@noble/hashes`.

- Credit Pavol Rusnak (`jsbip39`, if any notice retained), Paul Miller (`@noble/*` and `@scure/*`, MIT), `kjua` (MIT), `bech32cashaddr` (MIT), and `bip38`/`bip85` (MIT) in `THIRD-PARTY-LICENSES.txt` and the in-app Libraries section.

**Acceptance Criteria:**
- [ ] `LICENSE` retains upstream MIT copyright and adds fork copyright.
- [ ] `THIRD-PARTY-LICENSES.txt` matches every production dependency in `package-lock.json` with zero GPL/unlicensed crypto components.

---

## Backlog Summary by Label & Priority

- **Total Proposed Issues:** 33
- **Issue Count by Label** *(note: issues may carry multiple labels)*:
  - `security`: **22**
  - `deps`: **4**
  - `coins`: **11**
  - `feature`: **4**
  - `perf`: **4**
  - `ux`: **5**
  - `tests`: **3**
  - `ci`: **4**
  - `docs`: **3**
  - `release`: **4**