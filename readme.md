# BIP39 Tool

A tool for converting BIP39 mnemonic phrases to addresses and private keys.

## Online Version

https://iancoleman.io/bip39/

## Standalone offline version

Download `bip39-standalone.html` from
[the releases](https://github.com/mikeyb/bip39/releases), along with
`bip39-standalone.html.sha256` and `bip39-standalone.html.asc`.

Verify before opening (see [release_process.md](release_process.md#consumer-verification)):

```bash
sha256sum -c bip39-standalone.html.sha256
gpg --verify bip39-standalone.html.asc bip39-standalone.html
```

Open the file in a browser by double clicking it.

Need a coin removed from the default list? Use the unmaintained archive at git tag
[`v0.5.6-legacy`](https://github.com/mikeyb/bip39/releases/tag/v0.5.6-legacy) (full pre-B1 coin list; no security updates).

This can be compiled from source using the command `python compile.py`

## Usage

Enter your BIP39 phrase into the 'BIP39 Phrase' field, or press
'Generate Random Phrase'

If required, set the derivation path, although the defaults are quite usable.

See the table for a list of addresses generated from the phrase.

Toggle columns to blank to easily copy/paste a single column of data, eg to
import private keys into a wallet or supply someone with a list of addresses.

The BIP32 keys can be used at [bip32.org](https://bip32.org) if desired.

## Donations

Since this project is the efforts of many people, most of which don't appear in
the obvious places like code or issues, donating to the project itself causes
significant operational difficulties.

As a result, if you would like to support this project financially you are
encouraged to donate to one of the many groups that makes the internet a place
amenable to projects such as this one.

[Donation-accepting organizations and projects](https://en.bitcoin.it/wiki/Donation-accepting_organizations_and_projects)

If the list is too difficult to choose from, the EFF is a good choice.

[Electronic Frontier Foundation](https://supporters.eff.org/donate)

or for a direct bitcoin address, consider donating to the
[Free Software Foundation](https://www.fsf.org/about/ways-to-donate/)
at 1PC9aZC4hNX2rmmrt7uHTfYAS3hRbph4UN

![alt text](https://static.fsf.org/nosvn/images/bitcoin_qrcodes/fsf.png "FSF Bitcoin Address")

## Making changes

Please do not make modifications to `bip39-standalone.html`, since they will
be overwritten by `compile.py`.

Make changes in `src/*`.

Changes are applied during release using the command `python compile.py`, so
please do not commit changes to `bip39-standalone.html`

# Tests

See [TESTING.md](TESTING.md). Quick start:

```bash
npm ci
npx playwright install chromium
npm run test:ci
```

The legacy Jasmine/Selenium suite under `tests/` is optional; CI uses Vitest and
Playwright only.

# License

This BIP39 tool is released under the terms of the MIT license. See LICENSE for
more information or see https://opensource.org/licenses/MIT.
