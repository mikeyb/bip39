# BIP39 Tool

Convert BIP39 mnemonic phrases to addresses and private keys in the browser.

## Standalone offline page

1. Open [GitHub Releases](https://github.com/BuiltByGoat/bip39/releases) and download
   `bip39-standalone.html` and `SHA256SUMS` for the version you want.
2. On a machine with network access, verify the download before you trust it:

   ```bash
   sha256sum -c SHA256SUMS
   gh attestation verify bip39-standalone.html --repo BuiltByGoat/bip39
   ```

   ([GitHub CLI](https://cli.github.com/) required for attestation verification.)
   Or run `scripts/verify-release.sh` from the directory containing both files.
   See [release_process.md](release_process.md#consumer-verification).

3. Copy the verified `bip39-standalone.html` to an air-gapped machine (USB or other
   transfer). Open it from disk in a browser (double-click or file → open). No
   server or internet connection is required.

Need a coin removed from the default list? Use tag
[`v0.5.6-legacy`](https://github.com/BuiltByGoat/bip39/releases/tag/v0.5.6-legacy)
(full pre-B1 coin list; unmaintained).

## Build from source

```bash
npm ci
npm run build
npm run verify:repro
```

`npm run build` writes `bip39-standalone.html` (gitignored). Do not edit that
file directly; change `src/*` instead.

Bundled third-party libraries are listed in [THIRD-PARTY-LICENSES](THIRD-PARTY-LICENSES).

## Usage

Enter a BIP39 phrase in **BIP39 Phrase**, or use **Generate Random Phrase**.
Adjust the derivation path if needed. The table lists derived addresses and keys.
Use column toggles to hide fields you do not need when copying.

## Tests

See [TESTING.md](TESTING.md).

```bash
npm ci
npx playwright install chromium
npm run test:ci
```

The legacy Jasmine/Selenium suite under `tests/` is optional; CI uses Vitest and
Playwright.

## License

MIT. See [LICENSE](LICENSE). Third-party notices: [THIRD-PARTY-LICENSES](THIRD-PARTY-LICENSES).